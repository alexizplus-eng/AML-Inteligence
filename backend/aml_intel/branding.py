"""Official XM logo: fetched from the XM CDN image that xm.com itself publishes (og:image), never redrawn.

The download is restricted to the exact HTTPS host/path below, size-limited, validated as a real PNG/JPEG
image and re-encoded locally. No customer data is involved.
"""
import io
import threading
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

LOGO_URL = 'https://cloud.xm-cdn.com/static/xm/common/logos/revamp/XM-logo.jpg'
SOURCE_PAGE = 'https://www.xm.com/'
ALLOWED_HOST = 'cloud.xm-cdn.com'
_lock = threading.Lock()


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urlsplit(newurl).hostname != ALLOWED_HOST or urlsplit(newurl).scheme != 'https':
            raise ValueError('Unexpected redirect while downloading the XM logo')
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def normalise_image(raw: bytes) -> bytes:
    from PIL import Image
    if len(raw) > 2_000_000:
        raise ValueError('Logo exceeds 2 MB')
    with Image.open(io.BytesIO(raw)) as im:
        if im.format not in ('PNG', 'JPEG') or max(im.size) > 4096:
            raise ValueError('Logo must be a PNG or JPEG under 4096 px')
        im = im.convert('RGBA')
        im.thumbnail((480, 200))
        out = io.BytesIO()
        im.save(out, format='PNG')
    return out.getvalue()


def fetch_official(data_dir: Path) -> dict:
    with _lock:
        req = Request(LOGO_URL, headers={'User-Agent': 'AML-Intelligence/1.1', 'Accept': 'image/*'})
        with build_opener(_NoRedirect()).open(req, timeout=20) as r:
            if urlsplit(r.geturl()).hostname != ALLOWED_HOST:
                raise ValueError('Unexpected logo host')
            raw = r.read(2_000_001)
        png = normalise_image(raw)
        (Path(data_dir) / 'logo.png').write_bytes(png)
        return dict(source=LOGO_URL, page=SOURCE_PAGE, bytes=len(png))


def logo_path(data_dir: Path):
    p = Path(data_dir) / 'logo.png'
    return p if p.exists() else None
