"""Optional local OCR via the Tesseract executable. No network; no shell; bounded page count and runtime.

OCR output always carries a confidence value and is marked "verify against the page image".
"""
import io
import os
import shutil
import subprocess
from pathlib import Path

from ..config import MAX_OCR_PAGES

LANGS = ('eng', 'ell', 'eng+ell', 'rus', 'eng+rus', 'ara', 'eng+ara')


def executable():
    p = shutil.which('tesseract')
    if p:
        return p
    for base in (os.environ.get('ProgramFiles', 'C:/Program Files'), os.environ.get('ProgramFiles(x86)', 'C:/Program Files (x86)'),
                 os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Programs')):
        candidate = Path(base) / 'Tesseract-OCR' / 'tesseract.exe'
        if candidate.is_file():
            return str(candidate)
    return None


def status():
    exe = executable()
    if not exe:
        return dict(available=False, message='Tesseract OCR is not installed. Scanned pages will be flagged for manual review.')
    try:
        out = subprocess.run([exe, '--list-langs'], capture_output=True, timeout=15, check=False)
        langs = [l.strip() for l in out.stdout.decode('utf-8', 'replace').splitlines()[1:] if l.strip()]
    except Exception:
        langs = []
    return dict(available=True, path=exe, languages=langs, message='Local OCR available.')


def recognize(data: bytes, page_no: int, lang='eng'):
    import pypdfium2 as pdfium
    exe = executable()
    if not exe:
        raise RuntimeError('Tesseract not installed')
    if lang not in LANGS:
        raise ValueError('Unsupported OCR language option')
    from .reader import PDFIUM_LOCK
    with PDFIUM_LOCK:
        png = _render(pdfium, data, page_no)
    return _tesseract(exe, png, lang)


def _render(pdfium, data, page_no):
    doc = pdfium.PdfDocument(data)
    try:
        page = doc[page_no - 1]
        w, h = page.get_size()
        scale = min(3.0, (14_000_000 / max(1, w * h)) ** .5)
        bitmap = page.render(scale=scale)
        img = bitmap.to_pil()
        buf = io.BytesIO()
        img.save(buf, format='PNG')
        bitmap.close()
        page.close()
    finally:
        doc.close()
    return buf.getvalue()


def _tesseract(exe, png, lang):
    proc = subprocess.run([exe, 'stdin', 'stdout', '-l', lang, 'tsv'], input=png, capture_output=True, timeout=90, check=False)
    if proc.returncode:
        raise RuntimeError('Tesseract failed; check that the language pack is installed')
    lines, confs = {}, []
    for row in proc.stdout.decode('utf-8', 'replace').splitlines()[1:]:
        parts = row.split('\t')
        if len(parts) < 12 or not parts[11].strip():
            continue
        key = (int(parts[2]), int(parts[3]), int(parts[4]))
        lines.setdefault(key, []).append(parts[11])
        try:
            c = float(parts[10])
            if c >= 0:
                confs.append(c)
        except ValueError:
            pass
    text = '\n'.join(' '.join(words) for _, words in sorted(lines.items()))
    conf = round(sum(confs) / len(confs), 1) if confs else 0.0
    return text[:300_000], conf


def enhance(data: bytes, pages: list, lang='eng'):
    """Run OCR on pages without embedded text. Returns list of warnings."""
    warnings = []
    budget = MAX_OCR_PAGES
    if not executable():
        if any(p['status'] == 'no_text' for p in pages):
            warnings.append('Some pages contain no embedded text (likely scanned) and OCR is not installed — review those pages manually.')
        return warnings
    for p in pages:
        if p['status'] != 'no_text':
            continue
        if budget <= 0:
            p['status'] = 'ocr_deferred'
            warnings.append(f'Page {p["page"]}: OCR skipped — {MAX_OCR_PAGES}-page OCR limit reached.')
            continue
        budget -= 1
        try:
            text, conf = recognize(data, p['page'], lang)
            p.update(text=text, method='local OCR (Tesseract)', confidence=conf, status='ocr' if text.strip() else 'ocr_empty')
            if conf < 75:
                warnings.append(f'Page {p["page"]}: low OCR confidence ({conf:.0f}%). Verify every extracted value against the page image.')
        except Exception as e:
            p['status'] = 'ocr_failed'
            warnings.append(f'Page {p["page"]}: OCR failed — {str(e)[:160]}')
    return warnings
