"""Fail if any file contains details from the real customer reports seen during development.

The details themselves are not written here (this file goes into version control): only SHA-256 fingerprints of the
lower-cased words and word pairs are stored. Each file is split into words, and every word and pair of neighbouring words is
fingerprinted and compared.

    python tools/privacy_scan.py [path ...]        (default: the whole project; exit code 1 on a hit)
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# sha256 of: an account number, a national ID number, a family name, and a two-word name (all from real reports).
FORBIDDEN = {
    '056290fb553893798cb1eecb98e5a627702e5c061859e772d44d9a59743b9c0c',
    'a2d94d0fbc6f3ff7fb7cd5538c6fc34689ec4a80248594e19b76e582bc002241',
    'e33608fbb683329abf5d0fd116f9d4d2f7866bfbaf33ec42f89e1199511a822e',
    '8330c898988764dab7243b40625b95abf422476fa3b1224f1fbd7742622e4ec2',
}
SKIP_DIRS = {'.git', 'node_modules', '__pycache__', '.pytest_cache', '.venv', 'dist_windows', 'build', 'dist'}
SKIP_EXT = {'.png', '.jpg', '.jpeg', '.ico', '.mp4', '.zip', '.exe', '.pdf', '.pyc', '.sqlite3', '.woff', '.woff2', '.ttf'}
WORD = re.compile(r'[a-z0-9]+')


def fp(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def tokens(text):
    words = WORD.findall(text.lower())
    for i, w in enumerate(words):
        yield w
        if i + 1 < len(words):
            yield w + ' ' + words[i + 1]


def scan_bytes(data, forbidden=None):
    forbidden = FORBIDDEN if forbidden is None else forbidden
    text = data.decode('utf-8', errors='ignore')
    return sorted({t for t in tokens(text) if fp(t) in forbidden})


def files(paths):
    for p in paths:
        p = Path(p)
        if p.is_file():
            yield p
            continue
        for f in p.rglob('*'):
            if f.is_file() and not (set(f.relative_to(p).parts) & SKIP_DIRS) and f.suffix.lower() not in SKIP_EXT:
                yield f


def main(argv):
    hits = []
    for f in files(argv or [ROOT]):
        try:
            if scan_bytes(f.read_bytes()):
                hits.append(f)
        except OSError:
            continue
    for h in hits:
        print('REAL CUSTOMER DATA FOUND:', h)
    print(f'privacy scan: {len(hits)} file(s) with real customer data')
    return 1 if hits else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
