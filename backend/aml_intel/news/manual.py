"""Manual import of publications a person saved from a regulator's website (or received by email).

Used where the publisher refuses automated reading (robots.txt, anti-bot checks): a person opens the page in their own
browser, saves it, and the application reads the saved copy. Files are untrusted data — size and type are limited, nothing
in them is executed, HTML is reduced to text, and only PDF attachments of emails are read (through the isolated reader).

Accepted: .html / .htm (saved page), .mhtml / .mht (Chrome/Edge "single file" page), .pdf, .eml (email).
"""
import email
import hashlib
import html as htmlmod
import re
from email import policy
from urllib.parse import urlsplit

from .authorities import AUTHORITIES

MAX_BYTES = 25_000_000
MAX_ATTACHMENTS = 5
EXTENSIONS = {'.html': 'html', '.htm': 'html', '.mhtml': 'mhtml', '.mht': 'mhtml', '.pdf': 'pdf', '.eml': 'eml'}
SKIP = re.compile(r'(^~\$|^\.|\.(crdownload|part|tmp|partial|download)$|\.reason\.txt$|^readme\.txt$)', re.I)


class ImportRefused(ValueError):
    pass


def kind_of(filename, data):
    ext = '.' + filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''
    if ext not in EXTENSIONS:
        raise ImportRefused(f'“{filename}” is not a supported file type — use a saved web page (.html, .mhtml), a PDF or an email (.eml).')
    if not data:
        raise ImportRefused(f'“{filename}” is empty.')
    if len(data) > MAX_BYTES:
        raise ImportRefused(f'“{filename}” is larger than {MAX_BYTES // 1_000_000} MB.')
    k = EXTENSIONS[ext]
    if k == 'pdf' and not data[:1024].lstrip().startswith(b'%PDF-'):
        raise ImportRefused(f'“{filename}” does not look like a PDF document.')
    if k == 'html' and b'<' not in data[:4096]:
        raise ImportRefused(f'“{filename}” does not look like a saved web page.')
    return k


def _decode(b, charset=None):
    for cs in (charset, 'utf-8', 'windows-1252', 'latin-1'):
        if not cs:
            continue
        try:
            return b.decode(cs)
        except (LookupError, UnicodeDecodeError):
            continue
    return b.decode('utf-8', errors='replace')


def _html_charset(b):
    m = re.search(rb'<meta[^>]+charset=["\']?([A-Za-z0-9_\-]+)', b[:4096], re.I)
    return m.group(1).decode('ascii', 'ignore') if m else None


def saved_from(html):
    """The page's own address as recorded by the browser or the page (never guessed)."""
    for rx in (r'<!--\s*saved from url=\(\d+\)(https?://[^\s>]+?)\s*-->', r'<link[^>]+rel=["\']canonical["\'][^>]*href=["\'](https?://[^"\']+)',
               r'<link[^>]+href=["\'](https?://[^"\']+)["\'][^>]*rel=["\']canonical', r'<meta[^>]+property=["\']og:url["\'][^>]*content=["\'](https?://[^"\']+)',
               r'<base[^>]+href=["\'](https?://[^"\']+)'):
        m = re.search(rx, html[:200_000], re.I)
        if m:
            return htmlmod.unescape(m.group(1))
    return None


def title_of(html):
    for rx in (r'<h1\b[^>]*>(.*?)</h1>', r'<title\b[^>]*>(.*?)</title>'):
        m = re.search(rx, html, re.I | re.S)
        if m:
            t = re.sub(r'\s+', ' ', htmlmod.unescape(re.sub(r'<[^>]+>', ' ', m.group(1)))).strip()
            if t:
                return t[:300]
    return None


def authority_for(urls=(), sender=''):
    """Which of our regulators a file belongs to, from the official addresses it contains (or the email sender's domain)."""
    hosts = []
    for u in urls:
        try:
            h = (urlsplit(u).hostname or '').lower()
        except ValueError:
            continue
        if h:
            hosts.append(h)
    m = re.search(r'@([A-Za-z0-9.\-]+)', sender or '')
    if m:
        hosts.append(m.group(1).lower())
    for key, a in AUTHORITIES.items():
        if key == 'ofac':
            continue
        dom = (urlsplit(a['website']).hostname or '').lower().removeprefix('www.')
        if any(h == dom or h.endswith('.' + dom) for h in hosts):
            return key
    return None


def read(filename, data):
    """Parse an uploaded file. Returns a dict: kind, sha256, html (for pages), pdf (bytes), text, title, url, sender,
    email_date, attachments [(name, pdf bytes)], links [urls]."""
    k = kind_of(filename, data)
    out = dict(kind=k, filename=filename, sha256=hashlib.sha256(data).hexdigest(), html=None, pdf=None, text='', title=None, url=None,
               sender='', email_date=None, attachments=[], links=[])
    if k == 'pdf':
        out['pdf'] = data
        return out
    if k == 'html':
        html = _decode(data, _html_charset(data))
        out.update(html=html, url=saved_from(html), title=title_of(html))
        out['links'] = re.findall(r'href=["\'](https?://[^"\']+)', html, re.I)[:2000]
        return out
    msg = email.message_from_bytes(data, policy=policy.default)
    if k == 'mhtml':
        loc = msg.get('Snapshot-Content-Location')
        part = next((p for p in msg.walk() if p.get_content_type() == 'text/html'), None)
        if part is None:
            raise ImportRefused(f'“{filename}” contains no web page.')
        raw = part.get_payload(decode=True) or b''
        html = _decode(raw, part.get_content_charset())
        out.update(html=html, url=loc or part.get('Content-Location') or saved_from(html), title=title_of(html) or msg.get('Subject'))
        out['links'] = re.findall(r'href=["\'](https?://[^"\']+)', html, re.I)[:2000]
        return out
    # .eml
    out['title'] = str(msg.get('Subject') or '').strip()[:300] or None
    out['sender'] = str(msg.get('From') or '')
    out['email_date'] = str(msg.get('Date') or '') or None
    text_part = msg.get_body(preferencelist=('plain',))
    html_part = msg.get_body(preferencelist=('html',))
    if text_part is not None:
        out['text'] = text_part.get_content()
    elif html_part is not None:
        h = html_part.get_content()
        out['text'] = re.sub(r'\n\s*\n+', '\n', htmlmod.unescape(re.sub(r'<[^>]+>', '\n', re.sub(r'(?is)<(script|style)\b.*?</\1>', ' ', h))))
    links = re.findall(r'https?://[^\s<>"\')\]]+', out['text'])
    if html_part is not None:
        links += re.findall(r'href=["\'](https?://[^"\']+)', html_part.get_content(), re.I)
    out['links'] = [l.rstrip('.,;') for l in links][:500]
    for p in msg.iter_attachments():
        name = p.get_filename() or 'attachment'
        if (p.get_content_type() == 'application/pdf' or name.lower().endswith('.pdf')) and len(out['attachments']) < MAX_ATTACHMENTS:
            b = p.get_payload(decode=True) or b''
            if b.lstrip().startswith(b'%PDF-') and len(b) <= 12_000_000:
                out['attachments'].append((name[:200], b))
    return out
