"""PDF text extraction in an isolated child process (protection against malformed or malicious PDFs).

The parent validates size/magic bytes; the child process opens the document with PDFium, extracts text per
page and exits. A crash, hang or memory blow-up in the child cannot take the application down and is reported
as an extraction error. Embedded JavaScript, forms and attachments are never executed or opened.
"""
import functools
import multiprocessing as mp
import re
import threading

from ..config import MAX_PDF_BYTES, MAX_PDF_PAGES, PDF_TIMEOUT_SECONDS


class PdfError(ValueError):
    pass


# PDFium is not thread-safe: every in-process PDFium call is serialised through this lock.
PDFIUM_LOCK = threading.RLock()


def pdfium_locked(fn):
    @functools.wraps(fn)
    def wrapper(*a, **k):
        with PDFIUM_LOCK:
            return fn(*a, **k)
    return wrapper


def validate_bytes(data: bytes):
    if not data:
        raise PdfError('Empty file.')
    if len(data) > MAX_PDF_BYTES:
        raise PdfError(f'File exceeds the {MAX_PDF_BYTES // (1024 * 1024)} MB limit.')
    head = data[:1024]
    if b'%PDF-' not in head:
        raise PdfError('Unsupported format — the file is not a PDF.')


# Two-column comparison tables used by providers: (left header, right header, label-column width, stop words)
TABLES = [
    ('Client/Submitted Data', 'World-Check Data', 140, ('KEY DATA',)),
    ('Input Information', 'Source Information', 60, ('IDs', 'Addresses', 'Additional Information', 'Copyright')),
]


def _find(tp, needle):
    s = tp.search(needle, match_case=False, match_whole_word=False)
    try:
        occ = s.get_next()
    finally:
        s.close()
    if not occ:
        return None
    boxes = [tp.get_charbox(i) for i in range(occ[0], occ[0] + occ[1])]
    return min(b[0] for b in boxes), max(b[3] for b in boxes), min(b[1] for b in boxes)


def _tables(tp):
    """Read two-column comparison tables by position so the customer's and the list's values stay separate.

    Rows are found from the label column; each cell's text is then read from its own rectangle."""
    out = []
    for left, right, label_w, stops in TABLES:
        a, b = _find(tp, left), _find(tp, right)
        if not a or not b:
            continue
        x1, x2, head_bottom = a[0] - 6, b[0] - 6, min(a[2], b[2])
        lab = []
        for i in range(tp.count_chars()):
            ch = tp.get_text_range(i, 1)
            if not ch.strip():
                continue
            l, bo, r, t = tp.get_charbox(i)
            if x1 - label_w <= l < x1 - 2 and t < head_bottom - 1:
                lab.append(((bo + t) / 2, t, bo))
        lab.sort(reverse=True)
        groups = []
        for mid, t, bo in lab:
            if groups and groups[-1]['mid'] - mid < 7:
                g = groups[-1]
                g['top'], g['bottom'] = max(g['top'], t), min(g['bottom'], bo)
            else:
                groups.append(dict(mid=mid, top=t, bottom=bo))
        rows, prev = [], None
        for gi, g in enumerate(groups):
            if prev is not None and prev['bottom'] - g['top'] > 40:
                break
            top = g['top'] + 3
            bottom = groups[gi + 1]['top'] + 1 if gi + 1 < len(groups) else g['bottom'] - 14
            cell = lambda l_, r_: ' '.join((tp.get_text_bounded(left=l_, bottom=bottom, right=r_, top=top) or '').split())
            label = cell(x1 - label_w, x1 - 1)
            if any(label.upper().startswith(sw.upper()) for sw in stops) or not re.fullmatch(r'[A-Z][A-Za-z ()/#.&-]{1,40}', label):
                break  # left the table (e.g. running into a paragraph below it)
            rows.append(dict(label=label, left=cell(x1, x2 - 1), right=cell(x2, x2 + 260)))
            prev = g
            if len(rows) >= 25:
                break
        if rows:
            out.append(dict(headers=[left, right], rows=rows))
    return out


def _extract(data: bytes):
    import pypdfium2 as pdfium
    try:
        doc = pdfium.PdfDocument(data)
    except pdfium.PdfiumError as e:
        msg = str(e)
        if 'password' in msg.lower():
            raise PdfError('Password-protected PDF — not processed. Ask the provider for an unprotected export.')
        raise PdfError('PDF could not be opened (damaged or unsupported): ' + msg[:160])
    try:
        n = len(doc)
        if n > MAX_PDF_PAGES:
            raise PdfError(f'PDF has {n} pages; limit is {MAX_PDF_PAGES}.')
        pages = []
        for i in range(n):
            page = doc[i]
            try:
                tp = page.get_textpage()
                text = tp.get_text_bounded() or ''
                try:
                    tables = _tables(tp)
                except Exception:
                    tables = []
                tp.close()
                text = text.replace('\r\n', '\n').replace('\r', '\n').replace('\x02', '-')  # PDFium marks line-break hyphens as \x02
                status = 'text' if text.strip() else 'no_text'
                pages.append(dict(page=i + 1, text=text, method='embedded text', status=status, confidence=None, tables=tables))
            except Exception as e:  # keep other pages
                pages.append(dict(page=i + 1, text='', method='failed', status='error', error=str(e)[:200], confidence=None))
            finally:
                page.close()
        return pages
    finally:
        doc.close()


def _child(data, q):
    try:
        q.put(('ok', _extract(data)))
    except PdfError as e:
        q.put(('error', str(e)))
    except Exception as e:
        q.put(('error', 'Extraction failed: ' + str(e)[:200]))


def extract_pages(data: bytes, isolated=True):
    validate_bytes(data)
    if not isolated:
        with PDFIUM_LOCK:
            return _extract(data)
    ctx = mp.get_context('spawn')
    q = ctx.Queue()
    p = ctx.Process(target=_child, args=(data, q), daemon=True)
    p.start()
    import queue as _queue
    import time as _time
    deadline = _time.monotonic() + PDF_TIMEOUT_SECONDS
    try:
        while True:
            try:
                kind, payload = q.get(timeout=0.25)
                break
            except _queue.Empty:
                if not p.is_alive():
                    try:
                        kind, payload = q.get(timeout=1)
                        break
                    except _queue.Empty:
                        raise PdfError(f'The isolated PDF extraction process stopped unexpectedly (exit code {p.exitcode}). The file may be malformed.')
                if _time.monotonic() > deadline:
                    p.kill()
                    raise PdfError('PDF processing timed out — the file may be malformed or too complex.')
    finally:
        p.join(5)
        if p.is_alive():
            p.kill()
    if kind == 'error':
        raise PdfError(payload)
    return payload


@pdfium_locked
def render_page_png(data: bytes, page_no: int, scale=1.6) -> bytes:
    import io
    import pypdfium2 as pdfium
    doc = pdfium.PdfDocument(data)
    try:
        if not 1 <= page_no <= len(doc):
            raise PdfError('Page out of range')
        page = doc[page_no - 1]
        bitmap = page.render(scale=scale)
        img = bitmap.to_pil()
        buf = io.BytesIO()
        img.save(buf, format='PNG', optimize=True)
        bitmap.close()
        page.close()
        return buf.getvalue()
    finally:
        doc.close()


@pdfium_locked
def find_boxes(data: bytes, page_no: int, needle: str, scale=1.6):
    """Return rectangles (in rendered-pixel coordinates) where ``needle`` occurs on a page, for highlighting."""
    import pypdfium2 as pdfium
    needle = re.sub(r'\s+', ' ', needle or '').strip()
    if not needle:
        return []
    doc = pdfium.PdfDocument(data)
    try:
        page = doc[page_no - 1]
        width, height = page.get_size()
        tp = page.get_textpage()
        boxes = []
        try:
            searcher = tp.search(needle[:200], match_case=False, match_whole_word=False)
            while True:
                occ = searcher.get_next()
                if not occ:
                    break
                start, count = occ
                for (l, b, r, t) in [tp.get_charbox(i) for i in range(start, start + count)]:
                    if r - l > 0.3 and t - b > 2:
                        boxes.append((l, b, r, t))
            searcher.close()
        finally:
            tp.close()
            page.close()
        if not boxes:
            return []
        # Merge character boxes into line rectangles.
        lines = []
        for l, b, r, t in sorted(boxes, key=lambda x: (-x[3], x[0])):
            if lines and min(lines[-1][3], t) - max(lines[-1][1], b) > 0.5 * (t - b):
                L = lines[-1]
                lines[-1] = (min(L[0], l), min(L[1], b), max(L[2], r), max(L[3], t))
            else:
                lines.append((l, b, r, t))
        return [dict(x=(l - 2) * scale, y=(height - t - 2) * scale, w=(r - l + 4) * scale, h=(t - b + 4) * scale) for l, b, r, t in lines]
    finally:
        doc.close()
