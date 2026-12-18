"""2.0: sanctions list changes, customer check against new listings, sources added in Settings, filters, case summary,
time to decision, switchable report readers. Fictional data and fake official sources only."""
import pytest
from fastapi.testclient import TestClient

from aml_intel import casesummary
from aml_intel.api.app import create_app
from aml_intel.news import authorities as A, catalogue
from aml_intel.news.service import NewsError, NewsService
from aml_intel.screening import listdiff
from aml_intel.screening.lists.ofac import Entry
from aml_intel.services import Services
from helpers import PERSON, services
import news_fixtures as nfx


def E(uid, name, programs=('PROG-1',), dob=('1970',)):
    return Entry(uid, name, 'Individual', (), tuple(programs), '', {'dob': tuple(dob)})


OLD = [E('UN-1', 'Fictional Person One'), E('UN-2', 'Fictional Person Two'), E('UN-3', 'Fictional Person Three')]
NEW = [E('UN-1', 'Fictional Person One'), E('UN-3', 'Fictional Person Three', dob=('1971',)), E('UN-4', 'John Michael Example')]


def meta(sha, published='2026-12-01'):
    return dict(sha256=sha * 8, published=published, retrieved_at='2026-12-14T10:00:00+00:00', count=3, source='https://official.example/list.xml')


def test_list_diff_is_exact_by_reference():
    d = listdiff.diff(OLD, NEW)
    assert [e['uid'] for e in d['added']] == ['UN-4'] and [e['uid'] for e in d['removed']] == ['UN-2']
    assert d['amended'] == [dict(uid='UN-3', name='Fictional Person Three', kind='Individual', programs=['PROG-1'], changed=['attrs'])]


def test_list_changes_become_updates_with_customer_check(tmp_path):
    svc = Services(tmp_path)
    svc.create_case(PERSON)                                     # PERSON is "John Michael Example"
    (tmp_path / 'lists').mkdir(exist_ok=True)
    listdiff.record(tmp_path, 'UN', None, meta('a'), None, OLD)                       # first download: baseline only
    news = NewsService(svc.db, tmp_path, fetcher=nfx.FakeWeb(nfx.base_notices(), nfx.fedreg_results()), sleep=lambda s: None,
                       list_loader=lambda d, k: meta('b'))
    r = news.refresh('un_list_changes')
    assert r['new'] == 0 and 'No change since the starting point' in r['warnings'][0]
    listdiff.record(tmp_path, 'UN', meta('a'), meta('b', '2026-12-13'), OLD, NEW)
    r = news.refresh('un_list_changes')
    assert r['new'] == 1 and not r['initial_import']
    item = news.list_items('all', authority='un')[0]
    assert item['title'] == 'UN Security Council Consolidated List: 1 addition(s), 1 amendment(s), 1 removal(s)'
    full = news.get_item(item['id'])
    c = full['content']
    assert c['url'].startswith('https://main.un.org/') and set(c['categories']) == {'additions', 'amendments', 'removals'}
    assert c['customer_matches'][0]['listed_name'] == 'John Michael Example' and c['customer_matches'][0]['case_ref'].startswith('AML-')
    assert c['body_lines'][0].startswith('POSSIBLE MATCH WITH OPEN CASES')
    assert 'John Michael Example' not in str([v for k, v in c.items() if k not in ('body_lines', 'blocks', 'abstract', 'summary', 'customer_matches')])
    assert news.refresh('un_list_changes')['unchanged'] == 1                         # same change set is not duplicated
    assert [i['id'] for i in news.list_items('all', jurisdiction='International')] == [item['id']]
    assert news.list_items('all', category='removals') and not news.list_items('all', jurisdiction='Cyprus')


def test_list_never_downloaded_is_a_failure_not_silence(tmp_path):
    svc = Services(tmp_path)
    news = NewsService(svc.db, tmp_path, fetcher=nfx.FakeWeb(nfx.base_notices(), nfx.fedreg_results()), sleep=lambda s: None,
                       list_loader=lambda d, k: (_ for _ in ()).throw(ValueError('download refused')))
    with pytest.raises(NewsError, match='download refused'):
        news.refresh('eu_list_changes')
    s = next(x for x in news.sources() if x['id'] == 'eu_list_changes')
    assert s['freshness']['status'] == 'Failing'


FEED = '''<?xml version="1.0"?><rss version="2.0"><channel><title>Fictional Regulator</title>
<item><title>Warning: unauthorised firm Example Clone Ltd (FICTIONAL)</title><link>https://www.fictional-reg.example/news/1</link>
<pubDate>Mon, 14 Dec 2026 09:00:00 +0000</pubDate><description>Fictional warning.</description></item></channel></rss>'''


def test_add_official_feed_and_check_by_hand_link_from_settings(tmp_path):
    svc = Services(tmp_path)
    web = nfx.FakeWeb(nfx.base_notices(), nfx.fedreg_results(), {'https://www.fictional-reg.example/rss.xml': FEED})
    news = NewsService(svc.db, tmp_path, fetcher=web, sleep=lambda s: None)
    with pytest.raises(NewsError):
        news.add_custom(dict(kind='feed', url='http://www.fictional-reg.example/rss.xml', name='Fictional — News', new_authority=dict(name='Fictional Regulator', short='FR', jurisdiction='Atlantis')))
    r = news.add_custom(dict(kind='feed', url='https://www.fictional-reg.example/rss.xml', name='FR — News', doc_type='Warning',
                             new_authority=dict(name='Fictional Regulator Authority', short='FR', jurisdiction='Atlantis')))
    assert r['test']['ok'] and r['test']['result']['historical'] == 1
    sid = r['added']['id']
    assert A.AUTHORITIES['custom_fr']['jurisdiction'] == 'Atlantis' and catalogue.SOURCES[sid]['allowed_hosts'] == ['www.fictional-reg.example']
    cov = {c['key']: c for c in news.coverage()}
    assert cov['custom_fr']['channels'][0]['id'] == sid and cov['custom_fr']['channels'][0]['status']['kind'] == 'live'
    link = news.add_custom(dict(kind='link', url='https://www.fictional-reg.example/enforcement', name='FR — Enforcement (check by hand)', authority='custom_fr'))['added']
    cov = {c['key']: c for c in news.coverage()}
    assert any(m.get('custom_id') == link['id'] for m in cov['custom_fr']['manual'])
    # still there after a restart (stored in this database's settings, not in code)
    news2 = NewsService(svc.db, tmp_path, fetcher=web, sleep=lambda s: None)
    assert sid in catalogue.SOURCES and 'custom_fr' in A.AUTHORITIES and news2.custom_view()['sources'][0]['id'] == sid
    news2.remove_custom(sid)
    assert sid not in catalogue.SOURCES and len(news2.list_items('all', authority='custom_fr')) == 1   # stored updates are kept
    news2.remove_custom(link['id'])
    assert news2.custom_view()['links'] == []


def test_case_summary_text_pdf_and_suggestion(tmp_path):
    s = services(tmp_path)
    cid = s.create_case(PERSON)['id']
    k = s.add_manual_candidate(cid, 'John Michael Example', {'dob': '1970-02-20', 'nationality': 'British'})
    k2 = s.add_manual_candidate(cid, 'Jon Example', {'dob': '1966-01-01'})
    assert k['suggestion']['outcome'] == 'Possible Match' and 'Not a decision' in k['suggestion']['note']
    assert k2['suggestion']['outcome'] == 'Verify conflicting details'
    sm = casesummary.build(s, cid)
    t = casesummary.to_text(sm)
    assert 'ANALYST DECISION: not yet made' in t and 'Suggested outcome (application, for review): Possible Match' in t
    assert 'Hit #1 John Michael Example: no decision yet' in t and sm['time']['minutes'] is None
    s.save_decision(cid, k['id'], 'Possible Match', 'Name and DOB agree; passport copy requested from the customer.')
    s.save_decision(cid, k2['id'], 'False Positive', 'Date of birth 1966 contradicts the customer (1970) in the KYC passport.')
    sm = casesummary.build(s, cid)
    assert sm['time']['minutes'] is not None and not [x for x in sm['open_points'] if 'no decision' in x]
    assert casesummary.to_pdf(sm)[:5] == b'%PDF-'
    m = casesummary.time_metrics(s, baseline=30)
    assert m['last_30_days']['cases'] == 1 and m['baseline_minutes'] == 30 and m['weeks'][-1]['cases'] == 1


def test_api_summary_metrics_formats_and_custom_sources(tmp_path):
    app = create_app(tmp_path, token='T', fetch_logo=False)
    c = TestClient(app, headers={'X-AML-Token': 'T'})
    cid = c.post('/api/cases', json=dict(profile=PERSON)).json()['id']
    c.post(f'/api/cases/{cid}/candidates', json=dict(name='John Michael Example', attributes={'dob': '1970-02-20'}))
    sm = c.get(f'/api/cases/{cid}/summary').json()
    assert sm['text'].startswith('CASE SUMMARY') and sm['hits'][0]['suggestion']['outcome']
    pdf = c.get(f'/api/cases/{cid}/summary.pdf')
    assert pdf.status_code == 200 and pdf.content[:5] == b'%PDF-'
    assert c.get('/api/metrics/time').json()['weeks']
    fm = c.get('/api/report-formats').json()
    assert all(f['enabled'] for f in fm) and len(fm) == 3
    off = c.put('/api/report-formats', json=dict(name=fm[0]['name'], enabled=False)).json()
    assert not off[0]['enabled'] and app.state.svc.report_formats() == [f['name'] for f in fm[1:]]
    assert c.post('/api/news/custom', json=dict(kind='link', url='https://www.fictional-reg.example/x', name='Fictional link', authority='cysec')).json()['added']
    ov = c.get('/api/news/overview').json()
    assert 'International' in ov['jurisdictions'] and any(a['key'] == 'un' for a in ov['authorities'])


def test_switched_off_reader_falls_back_to_general_reader_with_a_warning():
    from aml_intel.ingestion import parser, providers
    pages = [dict(page=1, text='Bridger Insight XG\nSome report text', status='ok', method='text')]
    real = providers.detect
    try:
        providers.detect = lambda p: 'Bridger Insight XG (LexisNexis)'
        r = parser.parse(pages, formats=[])
        assert any('dedicated reader is switched off' in w for w in r['warnings'])
    finally:
        providers.detect = real


def test_list_change_matching_a_customer_is_critical_and_on_my_work(tmp_path):
    from aml_intel import workqueue
    svc = Services(tmp_path)
    svc.create_case(PERSON)
    (tmp_path / 'lists').mkdir(exist_ok=True)
    listdiff.record(tmp_path, 'EU', None, meta('a'), None, OLD)
    listdiff.record(tmp_path, 'EU', meta('a'), meta('b'), OLD, NEW)
    news = NewsService(svc.db, tmp_path, fetcher=nfx.FakeWeb(nfx.base_notices(), nfx.fedreg_results()), sleep=lambda s: None,
                       list_loader=lambda d, k: meta('b'))
    news.refresh('eu_list_changes')
    it = news.list_items('all', authority='eu')[0]
    assert it['priority'] == 'Critical' and it['doc_type'] == 'Sanctions list update' and 'open case' in it['priority_reason']
    w = workqueue.build(svc, news=news)
    assert w['items'][0]['kind'] == 'news' and w['items'][0]['status'] == 'risk' and w['items'][0]['link'] == 'updates'
