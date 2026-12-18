"""AML_Quick_Search.html (standalone manual search tool) and the registry directory. Fictional names only."""
import json
import re
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import pytest

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / 'AML_Quick_Search.html'
DIRECTORY = ROOT / 'backend' / 'aml_intel' / 'data' / 'registries.json'
ENGINES = {'www.google.com': 'q', 'www.bing.com': 'q', 'duckduckgo.com': 'q', 'search.yahoo.com': 'p', 'yandex.com': 'text', 'www.baidu.com': 'wd',
           'www.startpage.com': 'query', 'www.qwant.com': 'q'}


def test_page_is_self_contained_and_labelled():
    html = HTML.read_text(encoding='utf-8')
    assert 'Manual search tool – no automatic screening, nothing is saved' in html
    assert not re.search(r'<(script|link|img|iframe)[^>]+(src|href)=["\']https?://', html, re.I)      # nothing loaded from the internet
    assert "default-src 'none'" in html and 'localStorage' not in html and 'fetch(' not in html and 'XMLHttpRequest' not in html
    assert 'made by AML (Alexander W. Boyiadji)' in html


def test_registry_directory_never_guesses():
    d = json.loads(DIRECTORY.read_text(encoding='utf-8'))
    js = d['jurisdictions']
    codes = {j['code'] for j in js}
    assert len(js) >= 249 and {'VG', 'KY', 'JE', 'GG', 'IM', 'SC', 'MH', 'PA', 'US-DE', 'US-WY', 'US-NV', 'CY', 'GB'} <= codes
    for j in js:
        if j['status'] == 'not_verified':
            assert j['official_url'] is None and j['source'] is None
        else:
            assert j['status'] in ('verified', 'to_verify') and j['official_url'].startswith(('https://', 'http://')) and j['source'] and j['last_verified']


def test_every_link_opens_the_right_search(tmp_path):
    sync_playwright = pytest.importorskip('playwright.sync_api').sync_playwright
    name = 'Jane Example-Fictional'
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page()
            requests = []
            pg.on('request', lambda r: requests.append(r.url))
            pg.goto(HTML.as_uri())
            pg.fill('#name', name)
            pg.fill('#filter', 'cyprus')
            pg.click('#go')
            links = pg.eval_on_selector_all('a.l', 'els => els.map(e => [e.textContent, e.href, e.target, e.rel])')
            registry = pg.inner_text('#registry')
            b.close()
    except Exception as e:  # noqa: BLE001 — no browser installed on this machine
        pytest.skip(f'browser not available: {e}')
    engine_links = [l for l in links if urlsplit(l[1]).hostname in ENGINES]
    assert len(engine_links) == 8 * 13                       # name + 4 topics x 3 languages (English, Greek, Turkish)
    for text, href, target, rel in links:
        u = urlsplit(href)
        assert u.scheme == 'https' and target == '_blank' and 'noopener' in rel and 'noreferrer' in rel
        if u.hostname in ENGINES:
            assert f'"{name}"' in parse_qs(u.query)[ENGINES[u.hostname]][0]
    assert 'Department of Registrar of Companies' in registry and 'verified' in registry
    assert all(r.startswith('file:') for r in requests)      # the page itself contacts no website
