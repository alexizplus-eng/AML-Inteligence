"""Phase 2 — regulatory monitoring across seven jurisdictions. Synthetic fixtures only (tests/regulator_fixtures.py)."""
import json

import pytest

from aml_intel.news import authorities as A, catalogue, enrich
from aml_intel.news.fetch import RobotsDisallowed
from aml_intel.news.service import NewsError, NewsService
from aml_intel.services import Services
import news_fixtures as nfx
import regulator_fixtures as fx

BZ = 'belize_feed'
MU = 'mu_circulars'
BVI = 'bvi_latest'
BZ_URL = catalogue.SOURCES[BZ]['url']
MU_URL = catalogue.SOURCES[MU]['url']
BVI_URL = catalogue.SOURCES[BVI]['url']


class RawWeb(nfx.FakeWeb):
    """Fake network that can also return bytes (PDF documents)."""
    def __init__(self, pages=None, raw=None):
        super().__init__(nfx.base_notices(), nfx.fedreg_results(), pages)
        self.raw = dict(raw or {})

    def raw_fetch(self, url, hosts, accept='', max_bytes=0):
        self.calls.append(url)
        if url in self.raw:
            return self.raw[url], 'application/pdf', url
        text, final = self(url, hosts, accept)
        return text.encode(), 'text/html; charset=utf-8', final


@pytest.fixture
def env(tmp_path, monkeypatch):
    svc = Services(tmp_path)
    web = RawWeb(pages={BZ_URL: fx.belize_feed(), MU_URL: fx.mauritius_circulars(), BVI_URL: fx.bvi_consultations(),
                        'https://www.bvifsc.vg/news/consultative-documents/regulatory-code-amendments-2026': fx.bvi_consultation_detail(),
                        'https://www.bvifsc.vg/news/consultative-documents/older-paper': fx.bvi_consultation_detail()},
                 raw={'https://www.fscmauritius.org/media/1001/cl-12-2026.pdf': fx.circular_pdf(fx.CL12_LINES),
                      'https://www.fscmauritius.org/media/1000/cl-11-2026.pdf': fx.circular_pdf(['Circular Letter CL 11/2026 (FICTIONAL)'])})
    monkeypatch.setattr('aml_intel.news.service.POLITE_DELAY', 0)
    news = NewsService(svc.db, tmp_path, fetcher=web, raw_fetcher=web.raw_fetch, sleep=lambda s: None)
    monkeypatch.setattr(NewsService, 'me', staticmethod(lambda: 'alice'))
    svc.add_supervisor('Rita Reviewer', '432100')
    return svc, news, web


def items(news, source, view='all'):
    return [i for i in news.list_items(view) if i['source_id'] == source]


def find(news, text):
    return next(i for i in news.list_items('all') if text in i['title'])


# ------------------------------------------------------------------ catalogue
def test_seven_authorities_are_catalogued_with_channels_and_manual_registers():
    keys = {'cysec', 'bvi_fsc', 'fsc_belize', 'fsc_mauritius', 'fsa_seychelles', 'cma_kenya', 'fsca'}
    assert keys <= set(A.AUTHORITIES)
    for k in keys:
        chans = [s for s in catalogue.SOURCES.values() if s.get('authority') == k]
        assert chans, k
        assert A.AUTHORITIES[k]['manual'], k
        for s in chans:
            if s['kind'] == 'manual':
                assert s['allowed_hosts'] == [] and s['url'].startswith('https://')      # nothing is ever fetched for it
                continue
            assert s['url'].startswith('https://') and s['url'].split('/')[2] in s['allowed_hosts']
    assert catalogue.SOURCES[BZ]['url'] == 'https://www.belizefsc.org.bz/feed/'      # official domain (not fscbelize.bz)


# ------------------------------------------------------------------ classification, binding and dates
@pytest.mark.parametrize('title,section,expected', [
    ('Consultation Paper on the Draft Securities Industry (Amendment) Regulations', 'Announcement', 'Consultation'),
    ('Proposed Amendments to the Regulatory Code', None, 'Consultation'),
    ('Securities (Amendment) Regulations 2026', 'Consultation', 'Consultation'),        # consultation section wins
    ('Publication of the Securities (Licensing) Rules 2026', 'Announcement', 'Final rule'),
    ('C790 — Circular on leverage reporting', 'Announcement', 'Circular'),
    ('WARNING NOTICE – SAMPLE FX CAPITAL', 'Announcement', 'Warning'),
    ('Public Notice – Suspension of Licence – Example Ltd', 'Announcement', 'Licence change'),
    ('Administrative fine imposed on Example Ltd for non-compliance', 'Announcement', 'Enforcement'),
    ('Keynote address at the industry forum', 'Announcement', 'Announcement'),
    ('Guidance on outsourcing arrangements', None, 'Guidance'),
])
def test_document_types(title, section, expected):
    assert enrich.classify(title, section)[0] == expected


def test_a_consultation_is_never_binding():
    for title in ['Draft Conduct Standard on leverage', 'Request for proposals for amendments of capital markets regulations',
                  'Exposure draft: Joint Standard 1 of 2027', 'Final Rules 2027 — proposed']:
        t, binding, _ = enrich.classify(title, 'Final rule')
        assert t == 'Consultation' and binding == 'Proposal — not binding' and 'Binding' not in binding


def test_dates_only_from_explicit_wording_with_quote():
    blocks = [('p.1', 'This Circular Letter shall come into force on 1 March 2027. Licensees must confirm compliance to the Commission no later than 31 March 2027.'),
              ('page', 'Stakeholders are invited to submit comments by 20 January 2027.')]
    out = enrich.extract_dates(blocks)
    assert out['effective'] == dict(value='2027-03-01', quote='This Circular Letter shall come into force on 1 March 2027.', location='p.1')
    assert out['compliance_deadline']['value'] == '2027-03-31' and out['compliance_deadline']['location'] == 'p.1'
    assert out['consultation_closes']['value'] == '2027-01-20' and out['consultation_closes']['location'] == 'page'
    assert enrich.extract_dates([('page', 'Published on 10 December 2026. Effective immediately.')]) == {}   # nothing inferred
    assert enrich.parse_date('03/04/2027') is None and enrich.parse_date('25/04/2027') == '2027-04-25'   # never guess dd/mm vs mm/dd


def test_tags_and_reference():
    tags = {t['tag'] for t in enrich.tags_for('Leverage limits for retail CFD clients; client money safeguarding; AML/CFT due diligence')}
    assert {'Leverage', 'Client money', 'AML/CFT', 'Trading restrictions'} <= tags
    assert enrich.reference_for([('title', 'C790 — circular')])['value'] == 'C790'
    assert enrich.reference_for([('p.1', 'Conduct Standard 3 of 2027 (FAIS)')])['value'].startswith('Conduct Standard 3 of 2027')


def test_feed_parser_refuses_entities():
    with pytest.raises(ValueError, match='DTD'):
        enrich.parse_feed('<?xml version="1.0"?><!DOCTYPE x [<!ENTITY a "b">]><rss><channel></channel></rss>')


def test_real_layouts_bvi_fsca_kenya_seychelles():
    s = catalogue.SOURCES['bvi_latest']
    rows = enrich.parse_listing(fx.bvi_consultations(), s['url'], s['link_pattern'], scope=s['scope'])
    assert [r['published'] for r in rows] == ['2026-12-10', '2026-10-01', '2026-11-03']      # machine-readable dates, never guessed from 10/12
    assert all('/node/' not in r['url'] for r in rows) and len(rows) == 3                       # menus outside the list are ignored
    s = catalogue.SOURCES['za_news']
    rows = enrich.parse_rows(fx.fsca_rows(), s['url'], s['item_regex'])
    assert [r['published'] for r in rows] == ['2026-12-09', '2026-12-10'] and '/_api/cr3ad_newses(' in rows[0]['url']
    assert enrich.classify(rows[0]['title'], 'Announcement')[0] == 'Warning'
    s = catalogue.SOURCES['ke_notices']
    rows = enrich.parse_listing(fx.kenya_files(), s['url'], s['link_pattern'], scope=s['scope'], date_order=s['date_order'])
    assert [r['published'] for r in rows] == ['2026-10-03', '2026-11-16']                        # Kenya’s own day-month-year format
    s = catalogue.SOURCES['sc_circulars']
    rows = enrich.parse_listing(fx.seychelles_library(), s['url'], s['link_pattern'], scope=s['scope'], take='last', max_items=3)
    assert [r['title'][:14] for r in rows] == ['Circular No. 3', 'Circular No. 4', 'Circular No. 5'] and rows[0]['published'] is None


def test_browser_checks_and_http_redirects():
    from aml_intel.news import fetch
    with pytest.raises(fetch.BrowserCheck, match='does not bypass'):
        fetch._challenge(b'<html><head><title>Just a moment...</title></head><body>Enable JavaScript and cookies to continue</body></html>', 'https://x.test/a')
    with pytest.raises(fetch.BrowserCheck):
        fetch._challenge(b'<iframe src="/_Incapsula_Resource?x=1">Request unsuccessful. Incapsula incident ID: 1</iframe>', 'https://x.test/a')
    fetch._challenge(b'<html><body>Normal page</body></html>', 'https://x.test/a')
    assert fetch.upgrade('http://www.fscmauritius.org/a', {'www.fscmauritius.org'}) == 'https://www.fscmauritius.org/a'
    assert fetch.upgrade('http://evil.example/a', {'www.fscmauritius.org'}) == 'http://evil.example/a'


def test_feed_with_control_characters_is_repaired():
    bad = '<?xml version="1.0"?><rss version="2.0"><channel><item><title>Fees &amp; levies & mar\x02ket&nbsp;dynamics</title><link>https://www.cma.or.ke/x/</link></item></channel></rss>'
    items = enrich.parse_feed(bad)
    assert items[0]['title'] == 'Fees & levies & mar ket dynamics'


def test_browser_check_shows_as_unavailable_not_failing(env):
    from aml_intel.news.fetch import BrowserCheck
    svc, news, web = env
    web.pages[catalogue.SOURCES['mu_circulars']['url']] = BrowserCheck('The website answered /regulatory-framework/circulars/ with an anti-bot browser check (e.g. Cloudflare). The application does not bypass such checks — check this page manually')
    with pytest.raises(NewsError):
        news.refresh('mu_circulars')
    src = next(s for s in news.sources() if s['id'] == 'mu_circulars')
    assert src['channel_status']['kind'] == 'unavailable' and src['freshness']['status'] == 'Unavailable'
    ov = news.overview()
    assert not any(a['source_id'] == 'mu_circulars' for a in ov['alerts']) and any(u['source_id'] == 'mu_circulars' for u in ov['unavailable'])
    import datetime as dt
    with svc.db.tx() as c:
        c.execute('UPDATE news_sources SET last_attempt=? WHERE id=?', ((dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=2)).isoformat(timespec='seconds'), 'mu_circulars'))
    assert 'mu_circulars' not in news.due_sources()                                             # asked again once a day, not every 15 min


def test_listing_parser_uses_preceding_text_for_generic_links_and_nearest_date():
    rows = enrich.parse_listing(fx.mauritius_circulars(), MU_URL, catalogue.SOURCES[MU]['link_pattern'])
    assert [r['title'][:30] for r in rows] == ['Circular Letter CL 12/2026 — L', 'Circular Letter CL 11/2026 — S']
    assert rows[0]['published'] == fx.d(1).isoformat() and all('legal' not in r['url'] for r in rows)


# ------------------------------------------------------------------ acceptance
def test_consultation_from_feed_is_not_binding_and_unknown_deadline_stays_blank(env):
    svc, news, web = env
    news.refresh(BZ)
    c = find(news, 'Consultation Paper')
    assert c['doc_type'] == 'Consultation' and c['binding'] == 'Proposal — not binding'
    d = news.get_item(c['id'])
    assert d['content']['dates']['consultation_closes'] == '2027-02-15'
    assert d['content']['dates']['compliance_deadline'] is None and d['content']['dates']['effective'] is None
    assert 'Comments should be sent' in d['content']['date_evidence']['consultation_closes']['quote']
    w = find(news, 'WARNING NOTICE')
    assert w['doc_type'] == 'Warning' and news.get_item(w['id'])['content']['dates']['compliance_deadline'] is None
    assert find(news, 'Suspension of Licence')['doc_type'] == 'Licence change'
    ext = news.get_item(find(news, 'Extension of Deadline')['id'])
    assert ext['content']['dates']['compliance_deadline'] == '2027-01-31'                     # stated in the notice itself
    assert ext['content']['date_evidence']['compliance_deadline']['location'] == 'feed text'


def test_corrected_notice_reopens_assessment(env):
    svc, news, web = env
    news.set_entities([dict(name='Example Global Ltd (FICTIONAL)', regulator='FSC Belize', licence_type='Securities dealer', jurisdiction='Belize',
                            services='forex, CFDs', client_types='retail')])
    news.refresh(BZ)
    it = find(news, 'Extension of Deadline')
    news.start_review(it['id'])
    news.set_entity(it['id'], 'Example Global Ltd (FICTIONAL)', 'Applies', 'All Belize licensees file nominee statements.', 'Rita Reviewer', '432100')
    news.assign(it['id'], 'alice')
    news.propose_closure(it['id'], 'Action completed', 'Statements filed with the Commission on time.')
    news.review(it['id'], 'Rita Reviewer', '432100', 'Approved')
    web.pages[BZ_URL] = fx.belize_feed(changed_text='<p>CORRECTION: All licensees must submit the statements no later than 28 February 2027.</p>')
    assert news.refresh(BZ)['amended'] == 1
    d = news.get_item(it['id'])
    assert d['review_status'] == 'Assigned' and d['review_renewed'] and len(d['versions']) == 2
    assert d['content']['dates']['compliance_deadline'] == '2027-02-28'
    assert d['entities'][0]['stale']                                        # applicability must be confirmed again
    assert any(x['op'] == 'added' and 'CORRECTION' in x['text'] for x in d['diff']['changes'])


def test_html_listing_reads_pdf_for_dates_with_page_reference(env):
    svc, news, web = env
    news.refresh(MU)                                       # historical baseline: listing only, no documents opened
    assert not any('pdf' in u for u in web.calls)
    web.pages[MU_URL] = fx.mauritius_circulars().replace('<table>', '<table><tr><td>' + fx.d(0).strftime('%d %B %Y') +
                                                         '</td><td><a href="/media/1002/cl-13-2026.pdf">Circular Letter CL 13/2026 — Leverage (FICTIONAL)</a></td></tr>')
    web.raw['https://www.fscmauritius.org/media/1002/cl-13-2026.pdf'] = fx.circular_pdf(fx.CL12_LINES)
    assert news.refresh(MU)['new'] == 1
    d = news.get_item(find(news, 'CL 13/2026')['id'])
    assert d['doc_type'] == 'Circular' and d['content']['dates']['effective'] == '2027-03-01'
    assert d['content']['date_evidence']['effective']['location'] == 'p.1'
    assert d['reference']['value'].startswith('CL 13/2026') or d['reference']['value'] == 'CL 13/2026'
    assert {'Leverage', 'Trading restrictions'} <= {t['tag'] for t in d['tags']}


def test_impact_mapping_explains_and_routes_for_review(env):
    svc, news, web = env
    news.set_entities([dict(name='Example Markets Ltd (FICTIONAL)', regulator='FSC Mauritius', licence_type='Investment Dealer', jurisdiction='Mauritius',
                            services='CFDs', client_types='retail')])
    news.refresh(MU)
    web.pages[MU_URL] = fx.mauritius_circulars().replace('<table>', '<table><tr><td>' + fx.d(0).strftime('%d %B %Y') +
                                                         '</td><td><a href="/media/1002/cl-13-2026.pdf">Circular Letter CL 13/2026 — Leverage limits for retail CFD clients (FICTIONAL)</a></td></tr>')
    web.raw['https://www.fscmauritius.org/media/1002/cl-13-2026.pdf'] = fx.circular_pdf(fx.CL12_LINES)
    news.refresh(MU)
    it = find(news, 'CL 13/2026')
    imp = it['impact'][0]
    assert imp['entity'] == 'Example Markets Ltd (FICTIONAL)' and imp['applicability'] == 'Unconfirmed' and imp['certainty'] == 'same regulator'
    assert any('FSC Mauritius' in b for b in imp['basis']) and any('CFDs' in b for b in imp['basis'])
    assert it['priority'] == 'Critical' and 'Rule 2' in it['priority_reason'] and 'Leverage' in it['priority_reason']
    assert it['id'] in [i['id'] for i in news.list_items('applicability')] and news.counts()['applicability'] >= 1
    news.set_entity(it['id'], 'Example Markets Ltd (FICTIONAL)', 'Applies', 'We offer CFDs to retail clients.', 'Rita Reviewer', '432100')
    assert it['id'] not in [i['id'] for i in news.list_items('applicability')]


def test_editable_priority_rules_and_override(env):
    svc, news, web = env
    news.refresh(BZ)
    w = find(news, 'WARNING NOTICE')
    assert w['priority'] == 'Informational'
    rules = news.rules()
    with pytest.raises(NewsError, match='reason'):
        news.set_rules([dict(priority='High', doc_types=['Warning'])])
    news.set_rules([dict(priority='High', doc_types=['Warning'], reason='Clone and scam warnings matter for our marketing team.')] + rules)
    news.apply_rules()
    w = find(news, 'WARNING NOTICE')
    assert w['priority'] == 'High' and 'Rule 1' in w['priority_reason'] and 'marketing team' in w['priority_reason']
    news.set_priority(w['id'], 'Medium', 'Reviewed: not relevant to our brands.')
    news.apply_rules()
    assert find(news, 'WARNING NOTICE')['priority'] == 'Medium'            # a reviewer override survives rule changes
    assert news.reset_rules() == enrich.default_rules()


def test_watchlists_for_firms_and_themes(env):
    svc, news, web = env
    news.set_watchlists([dict(name='Competitor: Sample FX', kind='firm', terms=['Sample FX Capital']),
                         dict(name='Theme: leverage', kind='theme', terms=['leverage'])])
    news.refresh(BZ)
    w = find(news, 'WARNING NOTICE')
    assert w['watch'][0]['name'] == 'Competitor: Sample FX'
    assert {x['name'] for x in find(news, 'Consultation Paper')['watch']} == {'Theme: leverage'}
    assert [i['title'][:15] for i in news.list_items('all', watch='1', source=BZ)].__len__() == 2


def test_coverage_shows_last_success_and_labels_unavailable_and_manual(env):
    svc, news, web = env
    web.pages[catalogue.SOURCES['cysec_announcements']['url']] = RobotsDisallowed('The publisher’s robots.txt disallows automated access to /en-GB/public-info/announcements/ — check this page manually')
    news.refresh(BZ)
    news.update_source('iscan_warnings', enabled=False)       # shared channel off: Belize's own feed decides its coverage
    with pytest.raises(NewsError):
        news.refresh('cysec_announcements')
    cov = {c['key']: c for c in news.coverage()}
    assert set(cov) >= {'ofac', 'cysec', 'bvi_fsc', 'fsc_belize', 'fsc_mauritius', 'fsa_seychelles', 'cma_kenya', 'fsca'}   # 2.0 adds more
    assert cov['fsc_belize']['manual_import'][0]['id'] == 'manual_fsc_belize'
    assert cov['fsc_belize']['overall'] == 'Covered — live' and cov['fsc_belize']['last_success']
    cy = {ch['id']: ch for ch in cov['cysec']['channels']}
    assert cy['cysec_announcements']['status']['kind'] == 'unavailable' and 'robots.txt' in cy['cysec_announcements']['status']['label']
    assert cov['fsca']['overall'] == 'Not yet verified' and cov['fsca']['last_success'] is None
    assert all(m['label'].startswith('Manual') for c in cov.values() for m in c['manual'])
    assert 'Consultation' in cov['fsc_belize']['doc_types']


def test_regulator_failure_keeps_data_and_never_looks_clean(env):
    svc, news, web = env
    news.refresh(BZ)
    n = len(items(news, BZ))
    web.pages[BZ_URL] = ConnectionError('Network error: timed out')
    with pytest.raises(NewsError):
        news.refresh(BZ)
    src = next(s for s in news.sources() if s['id'] == BZ)
    assert src['channel_status']['kind'] == 'failing' and len(items(news, BZ)) == n


def test_ofac_items_get_document_types_after_upgrade(env):
    svc, news, web = env
    news.refresh('ofac_recent_actions')
    types = {i['doc_type'] for i in items(news, 'ofac_recent_actions')}
    assert types <= set(A.DOC_TYPES) and 'Sanctions list update' in types
    news.refresh('federal_register_ofac')
    prop = find(news, 'Example Sanctions Regulations')
    assert prop['doc_type'] == 'Consultation' and prop['binding'] == 'Proposal — not binding'


def test_phase2_api(env, tmp_path, monkeypatch):
    from fastapi.testclient import TestClient
    from aml_intel.api.app import create_app
    svc, news, web = env
    app = create_app(tmp_path / 'api', token='T', allowed_hosts={'testserver'}, fetch_logo=False, news_fetcher=web)
    c, H = TestClient(app), {'X-AML-Token': 'T'}
    cov = c.get('/api/news/coverage', headers=H).json()
    assert len(cov) >= 8 and {x['short'] for x in cov} >= {'CySEC', 'FSCA', 'CMA Kenya'}
    assert c.put('/api/news/rules', headers=H, json=dict(rules=[dict(priority='Nope', reason='x')])).status_code == 400
    r = c.put('/api/news/watchlists', headers=H, json=dict(watchlists=[dict(name='Firm A', kind='firm', terms=['Alpha Ltd'])])).json()
    assert r[0]['terms'] == ['Alpha Ltd']
    assert c.post('/api/news/rules/reset', headers=H).status_code == 200
    assert c.get('/api/news/items?view=applicability&doc_type=Consultation&authority=fsc_belize', headers=H).status_code == 200


def test_dates_in_a_consultation_are_only_proposed(env):
    svc, news, web = env
    news.refresh(BZ)
    web.pages[BZ_URL] = fx.belize_feed(extra_items=[('Consultation Paper on Proposed Marketing Guidelines (FICTIONAL)', 'cp-marketing', fx.d(0),
                                                    ['Latest Publication', 'Public Notice'],
                                                    '<p>Comments are invited by 28 February 2027. The guidelines would apply from 1 June 2027.</p>')])
    news.refresh(BZ)
    d = news.get_item(find(news, 'Proposed Marketing Guidelines')['id'])
    assert d['content']['dates']['effective'] is None and d['content']['dates']['compliance_deadline'] is None
    assert d['content']['proposed_dates']['effective']['value'] == '2027-06-01'
    assert d['content']['dates']['consultation_closes'] == '2027-02-28'
    assert d['suggestions']['why'] and 'closing date' in d['suggestions']['actions'][0]


def test_ofac_and_regulator_scopes_and_dropdown_counts(env):
    svc, news, web = env
    news.set_entities([dict(name='Example Markets Ltd (FICTIONAL)', regulator='FSC Mauritius', jurisdiction='Mauritius', services='CFDs', client_types='retail')])
    news.refresh('ofac_recent_actions')
    news.refresh(MU)
    web.pages[MU_URL] = fx.mauritius_circulars().replace('<table>', '<table><tr><td>' + fx.d(0).strftime('%d %B %Y') +
                                                         '</td><td><a href="/media/1002/cl-13-2026.pdf">Circular Letter CL 13/2026 — Leverage limits for retail CFD clients (FICTIONAL)</a></td></tr>')
    web.raw['https://www.fscmauritius.org/media/1002/cl-13-2026.pdf'] = fx.circular_pdf(fx.CL12_LINES)
    news.refresh(MU)
    ofac = news.list_items('all', scope='ofac')
    regs = news.list_items('all', scope='regulators')
    assert ofac and regs and all(i['authority'] == 'ofac' for i in ofac) and all(i['authority'] != 'ofac' for i in regs)
    assert news.counts('regulators')['new'] == 1 and news.counts('ofac')['new'] == 0
    ac = news.authority_counts('all')
    assert ac['fsc_mauritius']['total'] == 3 and ac['ofac']['total'] == 3 and ac['cysec']['total'] == 0
    es = news.entity_summary()
    assert es[0]['name'] == 'Example Markets Ltd (FICTIONAL)' and es[0]['open'] == 1 and es[0]['to_confirm'] == 1
    assert len(news.list_items('all', scope='regulators', entity='Example Markets Ltd (FICTIONAL)')) == 3
    assert {i['title'][:24] for i in news.list_items('open', scope='regulators', entity='Example Markets Ltd (FICTIONAL)')} == {'Circular Letter CL 13/20'}
    ov = news.overview()
    assert set(ov['counts_by_scope']) == {'ofac', 'regulators'}
    with pytest.raises(NewsError):
        news.list_items('all', scope='nope')
