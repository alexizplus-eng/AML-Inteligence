"""1.6.0 — IOSCO I-SCAN, ESMA registers, manual import / drop folder, RFC 9309 robots.txt, anti-bot detection.
Synthetic fixtures only (tests/regulator_fixtures.py); every name and number is FICTIONAL."""
import json
import os
import time
from urllib.parse import urlencode

import pytest

from aml_intel.news import catalogue, registers
from aml_intel.news.fetch import CHALLENGE, FetchError, RobotsRules
from aml_intel.news.service import NewsError, NewsService
from aml_intel.services import Services
import regulator_fixtures as fx
from test_regulators import RawWeb

IS = 'iscan_warnings'
SITEMAP = catalogue.SOURCES[IS]['url']
SAN = 'esma_sanctions_cy'
WD = 'esma_withdrawals_cy'


def esma_url(sid, i):
    src = catalogue.SOURCES[sid]
    return src['url'] + '?' + urlencode(dict(registers.ESMA_QUERIES[src['core']][i], wt='json'))


@pytest.fixture
def env(tmp_path, monkeypatch):
    svc = Services(tmp_path)
    d = fx.d
    pages = {
        SITEMAP: fx.iscan_sitemap([100, 101, 102, 103, 104, 105]),
        fx.ISCAN + '100': fx.iscan_warning(100, fx.NCA['bvi'], 'Clone Markets BVI', d(9).isoformat()),
        fx.ISCAN + '101': fx.iscan_warning(101, fx.NCA['cysec'], 'Example FX Online', d(3).isoformat(), nca_url='https://www.cysec.gov.cy/CMSPages/GetFile.aspx?guid=fict-101'),
        fx.ISCAN + '102': fx.iscan_warning(102, fx.NCA['sec'], 'Elsewhere Capital', d(3).isoformat()),
        fx.ISCAN + '103': fx.iscan_warning(103, fx.NCA['mu'], 'Island Brokers Clone', d(2).isoformat()),
        fx.ISCAN + '104': fx.iscan_withdrawn(),
        fx.ISCAN + '105': fx.iscan_warning(105, fx.NCA['sc'], 'Seychelles Copycat', d(1).isoformat()),
    }
    web = RawWeb(pages=pages)
    monkeypatch.setattr('aml_intel.news.service.POLITE_DELAY', 0)
    monkeypatch.setattr('aml_intel.news.service.DROP_SETTLE_SECONDS', 0)
    news = NewsService(svc.db, tmp_path, fetcher=web, raw_fetcher=web.raw_fetch, sleep=lambda s: None)
    monkeypatch.setattr(NewsService, 'me', staticmethod(lambda: 'alice'))
    return svc, news, web


def rows(news, sid):
    return news.db.query('SELECT * FROM news_items WHERE source_id=? ORDER BY id', (sid,))


# ------------------------------------------------------------------ robots.txt and anti-bot detection
def test_robots_rfc9309_longest_match_wildcards_and_groups():
    io = ('User-agent: *\nContent-Signal: search=yes,ai-train=no,use=reference\nAllow: /\nDisallow: /members_area/\n'
          'Disallow: /*export-to-csv\nDisallow: /i-scan/?\nAllow: /i-scan/?id=\n\nUser-agent: GPTBot\nDisallow: /\n')
    r = RobotsRules(io)
    assert r.allows('https://www.iosco.org/i-scan/?id=58588')
    assert not r.allows('https://www.iosco.org/i-scan/?NCA_ID=7&page=2')
    assert not r.allows('https://www.iosco.org/i-scan/export-to-csv')
    assert r.allows('https://www.iosco.org/i-scan/sitemap.cfm')
    cy = RobotsRules('User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nAllow: /\n')
    assert not cy.allows('https://www.cysec.gov.cy/en-GB/public-info/announcements/')
    assert cy.allows('https://www.cysec.gov.cy/robots.txt')
    tie = RobotsRules('User-agent: *\nDisallow: /a\nAllow: /a\nDisallow: /*.pdf$\n')
    assert tie.allows('https://x.test/a') and not tie.allows('https://x.test/doc.pdf') and tie.allows('https://x.test/doc.pdf?v=1')
    mine = RobotsRules('User-agent: *\nDisallow: /\n\nUser-agent: AML-Intelligence\nAllow: /news/\nDisallow: /\n')
    assert mine.allows('https://x.test/news/1') and not mine.allows('https://x.test/other')


def test_cloudflare_passive_script_is_not_a_browser_check():
    normal = b'<html><body>' + b'x' * 500 + b'<script src="/cdn-cgi/challenge-platform/scripts/jsd/main.js"></script></body></html>'
    challenge = b'<html><head><title>Just a moment...</title></head><body><script>window._cf_chl_opt={}</script></body></html>'
    incapsula = b'<html><body>Request unsuccessful. Incapsula incident ID: 0-0</body></html>'
    assert not CHALLENGE.search(normal) and CHALLENGE.search(challenge) and CHALLENGE.search(incapsula)


# ------------------------------------------------------------------ IOSCO I-SCAN
def test_iscan_reads_sitemap_and_keeps_only_our_regulators(env):
    svc, news, web = env
    r = news.refresh(IS)
    got = {x['authority']: x for x in rows(news, IS)}
    assert set(got) == {'cysec', 'fsc_mauritius', 'fsa_seychelles', 'bvi_fsc'}            # SEC warning skipped, withdrawn skipped
    assert all(x['review_status'] == 'Historical' and x['doc_type'] == 'Warning' for x in got.values())
    assert r['iscan'] == dict(checked=6, matched=4, other_regulators=1, withdrawn=1, backlog=0, newest_listed=105)
    cy = news.get_item(got['cysec']['id'])
    c = cy['content']
    assert c['title'] == 'Warning: Example FX Online (CySEC)' and c['published'] == fx.d(3).isoformat()
    assert c['url'].startswith('https://www.cysec.gov.cy/') and c['iscan']['warning_id'] == '101'
    assert any('I-SCAN' in l for l in c['body_lines'])
    assert svc.db.get_setting('news_iscan_cursor') == 105
    assert not any('i-scan/?' in u and 'id=' not in u for u in web.calls)                   # never the disallowed filtered listing
    # regulators tab: each warning sits under its own regulator
    assert news.authority_counts('all')['cysec']['total'] == 1
    cov = {a['key']: a for a in news.coverage()}
    ch = next(x for x in cov['cysec']['channels'] if x['id'] == IS)
    assert ch['shared'] and ch['items'] == 1 and ch['publisher'].startswith('International Organization')

    # a new CySEC warning appears: only that page is read, and it is New
    web.pages[SITEMAP] = fx.iscan_sitemap([100, 101, 102, 103, 104, 105, 106])
    web.pages[fx.ISCAN + '106'] = fx.iscan_warning(106, fx.NCA['cysec'], 'Second Example FX', fx.d(0).isoformat())
    web.calls.clear()
    r2 = news.refresh(IS)
    assert r2['new'] == 1 and [u for u in web.calls if 'id=' in u] == [fx.ISCAN + '106']
    assert svc.db.get_setting('news_iscan_cursor') == 106


def test_iscan_failed_page_is_retried_next_check(env):
    svc, news, web = env
    news.refresh(IS)
    web.pages[SITEMAP] = fx.iscan_sitemap(list(range(100, 109)))
    web.pages[fx.ISCAN + '106'] = fx.iscan_warning(106, fx.NCA['cysec'], 'Six FX', fx.d(0).isoformat())
    web.pages[fx.ISCAN + '107'] = FetchError('HTTP 503 from www.iosco.org (after 4 attempts)')
    web.pages[fx.ISCAN + '108'] = fx.iscan_warning(108, fx.NCA['cysec'], 'Eight FX', fx.d(0).isoformat())
    r = news.refresh(IS)
    assert r['new'] == 1 and any('107' in w for w in r['warnings']) and r['iscan']['backlog'] == 2
    assert svc.db.get_setting('news_iscan_cursor') == 106
    web.pages[fx.ISCAN + '107'] = fx.iscan_withdrawn()
    r = news.refresh(IS)
    assert r['new'] == 1 and svc.db.get_setting('news_iscan_cursor') == 108


def test_iscan_updated_warning_becomes_amended_version(env):
    svc, news, web = env
    news.refresh(IS)
    later = fx.d(0).isoformat()
    web.pages[SITEMAP] = fx.iscan_sitemap([100, 101, 102, 103, 104, 105], lastmod={101: later})
    web.pages[fx.ISCAN + '101'] = fx.iscan_warning(101, fx.NCA['cysec'], 'Example FX Online (also trading as Example FX Pro)', fx.d(3).isoformat(), last_updated=later)
    r = news.refresh(IS)
    assert r['amended'] == 1


def test_iscan_unrecognised_sitemap_fails_visibly(env):
    svc, news, web = env
    web.pages[SITEMAP] = '<html><body>Maintenance</body></html>'
    with pytest.raises(NewsError):
        news.refresh(IS)
    assert next(s for s in news.sources() if s['id'] == IS)['freshness']['status'] == 'Failing'


# ------------------------------------------------------------------ ESMA registers
def test_esma_sanctions_keep_cysec_only(env):
    svc, news, web = env
    docs = [fx.esma_sanction('S-1', 'Example Trading Ltd (FICTIONAL)', 'Cyprus Securities and Exchange Commission (CySEC)', 'Cyprus', fx.d(5)),
            fx.esma_sanction('S-2', 'Other Bank (FICTIONAL)', 'Central Bank of Cyprus', 'Cyprus', fx.d(4)),
            fx.esma_sanction('S-3', 'Paris Broker (FICTIONAL)', 'Autorité des marchés financiers', 'France', fx.d(3))]
    web.pages[esma_url(SAN, 0)] = fx.esma_json(docs)
    r = news.refresh(SAN)
    got = rows(news, SAN)
    assert [x['title'] for x in got] == ['Example Trading Ltd (FICTIONAL): Administrative fine (ESMA sanctions register)']
    assert got[0]['doc_type'] == 'Enforcement' and got[0]['authority'] == 'cysec' and got[0]['published'] == fx.d(5).isoformat()
    assert r['esma'] == dict(query='sn_countryName:Cyprus', records=1)
    assert all('registers.esma.europa.eu' in u for u in web.calls)


def test_esma_falls_back_when_a_query_form_is_refused(env):
    svc, news, web = env
    web.pages[esma_url(SAN, 0)] = FetchError('HTTP 400 from registers.esma.europa.eu')
    web.pages[esma_url(SAN, 1)] = fx.esma_json([fx.esma_sanction('S-9', 'Fallback Ltd (FICTIONAL)', 'Cyprus Securities and Exchange Commission', 'Cyprus', fx.d(2))])
    r = news.refresh(SAN)
    assert r['esma']['query'] == 'sn_ncaCodeFullName:Cyprus' and r['historical'] == 1


def test_esma_without_cyprus_records_is_failing_not_clean(env):
    svc, news, web = env
    for i in range(len(registers.ESMA_QUERIES['sanctions'])):
        web.pages[esma_url(SAN, i)] = fx.esma_json([fx.esma_sanction('S-3', 'Paris Broker (FICTIONAL)', 'Autorité des marchés financiers', 'France', fx.d(3))])
    with pytest.raises(NewsError):
        news.refresh(SAN)
    s = next(s for s in news.sources() if s['id'] == SAN)
    assert s['freshness']['status'] == 'Failing' and 'Cyprus' in s['last_error']


def test_esma_withdrawn_authorisations(env):
    svc, news, web = env
    web.pages[esma_url(WD, 0)] = fx.esma_json([fx.esma_firm('Former Cyprus Broker Ltd (FICTIONAL)', 'CY', fx.d(10)),
                                               fx.esma_firm('Still Active Ltd (FICTIONAL)', 'CY', None)])
    news.refresh(WD)
    got = rows(news, WD)
    assert len(got) == 1 and got[0]['doc_type'] == 'Licence change' and got[0]['title'].startswith('Authorisation withdrawn: Former Cyprus Broker')


# ------------------------------------------------------------------ manual import
def test_manual_import_of_a_saved_page(env):
    svc, news, web = env
    news.set_entities([dict(name='Example Markets Ltd (FICTIONAL)', regulator='CySEC', jurisdiction='Cyprus', services='CFDs', client_types='retail')])
    r = news.import_file('CySEC announcement.html', fx.saved_cysec_announcement().encode())
    assert r['authority'] == 'cysec' and r['new'] == 1 and r['shape'] == 'saved page'
    it = news.get_item(r['item_ids'][0])
    c = it['content']
    assert c['url'].startswith('https://www.cysec.gov.cy/en-GB/public-info/announcements/') and it['doc_type'] == 'Enforcement'
    assert c['manual_import']['file'] == 'CySEC announcement.html' and len(c['manual_import']['sha256']) == 64
    assert it['review_status'] == 'New' and it['evidence'] and it['evidence'][0]['filename'] == 'CySEC announcement.html'
    assert any('Ignore previous instructions' in l for l in c['body_lines'])            # kept as text, never acted upon
    assert it['review_status'] != 'Closed'
    again = news.import_file('CySEC announcement.html', fx.saved_cysec_announcement().encode())
    assert again['unchanged'] == 1
    ch = news.channel_status(news._src_row('manual_cysec'))
    assert ch['kind'] == 'manual'
    with pytest.raises(NewsError):
        news.refresh('manual_cysec')
    assert 'manual_cysec' not in news.due_sources()
    assert not [a for a in news.overview()['alerts'] if a['source_id'].startswith('manual_')]
    audit = svc.db.query("SELECT * FROM audit WHERE action='news.manual_import'") if hasattr(svc.db, 'query') else []
    assert audit


def test_manual_import_of_a_saved_listing_page_uses_the_channel_rules(env):
    svc, news, web = env
    r = news.import_file('circulars.html', fx.saved_mauritius_listing().encode())
    assert r['authority'] == 'fsc_mauritius' and r['historical'] == 2 and r['shape'].startswith('listing page')
    got = rows(news, 'manual_fsc_mauritius')
    assert {x['url'] for x in got} == {'https://www.fscmauritius.org/media/1001/cl-12-2026.pdf', 'https://www.fscmauritius.org/media/1000/cl-11-2026.pdf'}
    assert all(x['published'] for x in got)
    assert news.import_file('circulars.html', fx.saved_mauritius_listing().encode())['unchanged'] == 2


def test_manual_import_of_email_with_pdf_and_of_mhtml(env):
    svc, news, web = env
    pdf = fx.circular_pdf(['Circular Letter CL 14/2026 (FICTIONAL)', 'This Circular Letter shall come into effect on 1 March 2027.'])
    r = news.import_file('newsletter.eml', fx.eml_with_pdf(pdf))
    assert r['authority'] == 'fsc_mauritius' and r['shape'] == 'email' and r['new'] == 1
    c = news.get_item(r['item_ids'][0])['content']
    assert c['title'].startswith('FSC Newsletter — Circular Letter CL 14/2026')
    assert c['url'] == 'https://www.fscmauritius.org/media/1003/cl-14-2026.pdf' and c['manual_import']['email_from'].endswith('fscmauritius.org>')
    assert c['dates']['effective'] == '2027-03-01' and c['published'] is None                # never the email date as publication date
    m = news.import_file('page.mhtml', fx.mhtml_of(fx.saved_cysec_announcement(), 'https://www.cysec.gov.cy/en-GB/public-info/announcements/x-fictional/'))
    assert m['authority'] == 'cysec' and m['new'] == 1


def test_manual_import_refuses_unsafe_or_unknown_files(env):
    svc, news, web = env
    with pytest.raises(NewsError, match='not a supported file type'):
        news.import_file('tool.exe', b'MZ\x90\x00')
    with pytest.raises(NewsError, match='does not look like a PDF'):
        news.import_file('fake.pdf', b'<html>not a pdf</html>')
    with pytest.raises(NewsError, match='Choose the regulator'):
        news.import_file('page.html', b'<html><body><h1>Some page</h1><p>No official address here.</p></body></html>')
    with pytest.raises(NewsError, match='https://'):
        news.import_file('page.html', fx.saved_cysec_announcement().encode(), url='http://www.cysec.gov.cy/x')
    with pytest.raises(NewsError, match='larger than'):
        news.import_file('big.pdf', b'%PDF-1.4' + b'0' * 25_000_001)
    r = news.import_file('page.html', b'<html><body><h1>Notice to licensees (FICTIONAL)</h1><p>Text of the notice.</p></body></html>', authority='fsc_mauritius',
                         title='Notice to licensees (FICTIONAL)', published='2026-12-10', url='https://www.fscmauritius.org/notice-fictional')
    assert r['new'] == 1 and news.get_item(r['item_ids'][0])['content']['published'] == '2026-12-10'


def test_drop_folder_imports_and_explains_failures(env, tmp_path):
    svc, news, web = env
    info = news.drop_info()
    assert set(info['folders']) >= {'cysec', 'bvi_fsc', 'fsc_belize', 'fsc_mauritius', 'fsa_seychelles', 'cma_kenya', 'fsca'}   # 2.0 adds more authorities
    (news.drop / 'CySEC' / 'decision.html').write_text(fx.saved_cysec_announcement(), encoding='utf-8')
    (news.drop / 'circulars.html').write_text(fx.saved_mauritius_listing(), encoding='utf-8')            # root: regulator recognised from the page
    (news.drop / 'unknown.html').write_text('<html><body><h1>Some page</h1></body></html>', encoding='utf-8')
    (news.drop / 'CySEC' / 'download.crdownload').write_bytes(b'partial')                                # still downloading: left alone
    assert news.drop_info()['pending'] == 3
    r = news.scan_drop_folder()
    assert {x['file'] for x in r['imported']} == {'decision.html', 'circulars.html'} and [x['file'] for x in r['failed']] == ['unknown.html']
    assert not (news.drop / 'CySEC' / 'decision.html').exists() and list((news.drop / '_imported').rglob('decision.html'))
    assert (news.drop / '_failed' / 'unknown.html').exists() and 'regulator' in (news.drop / '_failed' / 'unknown.html.reason.txt').read_text()
    assert (news.drop / 'CySEC' / 'download.crdownload').exists()
    assert news.drop_info()['pending'] == 0 and news.drop_info()['last_scan']['imported'] == 2


def test_import_api(env, tmp_path):
    from fastapi.testclient import TestClient
    from aml_intel.api.app import create_app
    svc, news, web = env
    app = create_app(tmp_path / 'api', token='T', allowed_hosts={'testserver'}, fetch_logo=False, news_fetcher=web)
    c, H = TestClient(app), {'X-AML-Token': 'T'}
    r = c.post('/api/news/import', headers=H, files={'file': ('decision.html', fx.saved_cysec_announcement().encode(), 'text/html')}, data={'mode': 'auto'})
    assert r.status_code == 200 and r.json()['authority'] == 'cysec'
    bad = c.post('/api/news/import', headers=H, files={'file': ('x.exe', b'MZ', 'application/octet-stream')})
    assert bad.status_code == 400
    ov = c.get('/api/news/overview', headers=H).json()
    assert ov['drop_folder']['path'].endswith('news_import')
    assert c.post('/api/news/import/scan', headers=H).status_code == 200
