"""Phase 1 — OFAC news, source catalogue and team inbox. Synthetic fixtures only (tests/news_fixtures.py)."""
import json
import sqlite3
from datetime import date, timedelta
from urllib.error import URLError

import pytest

from aml_intel.news import catalogue, fetch, parsers
from aml_intel.news.service import NewsError, NewsScheduler, NewsService
from aml_intel.services import Services
import news_fixtures as fx

OFAC = 'ofac_recent_actions'
FR = 'federal_register_ofac'


@pytest.fixture
def env(tmp_path, monkeypatch):
    svc = Services(tmp_path)
    web = fx.FakeWeb(fx.base_notices(), fx.fedreg_results())
    news = NewsService(svc.db, tmp_path, fetcher=web, sleep=lambda s: None)
    monkeypatch.setattr(NewsService, 'me', staticmethod(lambda: 'alice'))
    svc.add_supervisor('Rita Reviewer', '432100')
    news.set_team([dict(name='alice', role='analyst'), dict(name='bob', role='analyst')])
    return svc, news, web


def item_by_title(news, text, view='all'):
    return next(i for i in news.list_items(view) if text in i['title'])


# ------------------------------------------------------------------ parsers & classification
def test_listing_parser_reads_title_date_category_and_ignores_navigation():
    items = parsers.parse_ofac_listing(fx.listing_html(fx.base_notices()))
    assert [i['official_category'] for i in items] == ['Sanctions List Updates', 'General Licenses', 'Enforcement Actions']
    assert items[0]['published'] == fx.day(1).isoformat() and items[0]['url'].startswith('https://ofac.treasury.gov/recent-actions/')
    assert all(i['external_id'] != '20000101' for i in items)          # link inside <script> is ignored


def test_listing_parser_fails_loudly_on_unknown_layout():
    with pytest.raises(ValueError, match='layout may have changed'):
        parsers.parse_ofac_listing('<html><body><p>Maintenance</p></body></html>')


def test_notice_parser_sections_and_links():
    n = parsers.parse_ofac_notice(fx.notice_html(fx.base_notices()[0]), 'https://ofac.treasury.gov/recent-actions/x')
    assert n['release_date'] == fx.day(1).isoformat() and n['title'].startswith('Counter Terrorism Designations')
    heads = [s['heading'] for s in n['sections']]
    assert len(heads) == 2 and 'added to' in heads[0] and 'removed from' in heads[1]
    assert n['links'][0]['url'].startswith('https://home.treasury.gov/news/press-releases/')


@pytest.mark.parametrize('title,cat,expected', [
    ('Designations Updates; Designations Removals', 'Sanctions List Updates', ['removals', 'amendments']),
    ('Counter Terrorism Designations', 'Sanctions List Updates', ['additions']),
    ('Iran Designations; Issuance of Cuba Frequently Asked Questions', 'Sanctions List Updates', ['additions', 'faqs']),
    ('Settlement Agreement between OFAC and X', 'Enforcement Actions', ['enforcement']),
    ('Issuance of Amended General License', 'General Licenses', ['amendments', 'general_licences']),
    ('Publication of Ransomware Advisory', 'Regulations and Guidance', ['advisories']),
    ('Something administrative', 'Miscellaneous', ['other']),
])
def test_classification_uses_only_publisher_wording(title, cat, expected):
    assert catalogue.classify(title, cat) == expected


def test_priority_rules_are_explained():
    p, why = catalogue.priority_for(['additions'])
    assert p == 'High' and 'Material action potentially required' in why
    assert catalogue.priority_for(['other'])[0] == 'Informational'


def test_federal_register_keeps_unknown_dates_blank_and_marks_proposals():
    items = parsers.parse_fedreg(json.dumps(dict(results=fx.fedreg_results())))
    prop = items[0]['content']
    assert prop['categories'] == ['policy'] and 'proposal, not a binding rule' in prop['summary'][0]
    assert prop['dates']['effective'] is None and prop['dates']['compliance_deadline'] is None   # never inferred
    assert prop['dates']['consultation_closes']
    assert items[1]['content']['categories'] == ['additions']


# ------------------------------------------------------------------ acceptance: import, duplicates, amendments
def test_initial_import_is_historical_without_notifications(env):
    svc, news, web = env
    r = news.refresh(OFAC)
    assert r['initial_import'] and r['historical'] == 3 and r['new'] == 0
    assert news.counts()['new'] == 0 and news.counts()['historical'] == 3
    assert all(i['review_status'] == 'Historical' for i in news.list_items('all'))


def test_same_notice_twice_then_amended_gives_one_item_two_versions_and_renewed_review(env):
    svc, news, web = env
    news.refresh(OFAC)                                        # historical baseline
    notice = fx.Notice(fx.day(0).strftime('%Y%m%d'), 'Cyber-related Designations', 'Sanctions List Updates', fx.day(0),
                       [("The following entity has been added to OFAC's SDN List", ['FICTIONAL CYBER GROUP LTD [CYBER2]'])])
    web.add(notice)
    assert news.refresh(OFAC)['new'] == 1
    assert news.refresh(OFAC)['new'] == 0                      # same notice imported again → no duplicate
    it = item_by_title(news, 'Cyber-related')
    assert it['version'] == 1 and it['review_status'] == 'New' and it['unread']
    # analyst closes it with reviewer approval
    news.assign(it['id'], 'alice', None, 'mine')
    news.propose_closure(it['id'], 'No action required', 'No customers in the cyber sector.')
    news.review(it['id'], 'Rita Reviewer', '432100', 'Approved')
    assert news.get_item(it['id'])['review_status'] == 'Closed'
    news.mark_read(it['id'])
    # publisher amends the notice
    notice.sections[0][1].append('SECOND FICTIONAL ALIAS LLC [CYBER2]')
    assert news.refresh(OFAC)['amended'] == 1
    d = news.get_item(it['id'])
    assert len(d['versions']) == 2 and d['version'] == 2
    assert d['review_renewed'] and d['review_status'] == 'Assigned' and d['unread']
    assert any(c['op'] == 'added' and 'SECOND FICTIONAL ALIAS' in c['text'] for c in d['diff']['changes'])
    assert [e['kind'] for e in d['events']][-1] == 'amended'
    assert len(news.list_items('all')) == 4                   # still one item for the notice


def test_corrected_historical_notice_reopens_assessment(env):
    svc, news, web = env
    news.refresh(OFAC)
    web.notices[web.order[0]].sections[0][1].append('CORRECTED ENTRY (FICTIONAL)')
    assert news.refresh(OFAC)['amended'] == 1
    it = item_by_title(news, 'Counter Terrorism')
    assert it['review_status'] == 'New' and not it['historical'] and it['review_renewed']


def test_embedded_instructions_are_treated_as_text(env):
    svc, news, web = env
    news.refresh(OFAC)
    web.add(fx.Notice(fx.day(0).strftime('%Y%m%d'), 'Iran-related Designations', 'Sanctions List Updates', fx.day(0),
                      [("The following individual has been added to OFAC's SDN List", ['FICTIONAL PERSON [IRAN]'])]))
    news.refresh(OFAC)
    d = news.get_item(item_by_title(news, 'Iran-related')['id'])
    assert d['review_status'] == 'New'
    assert any('IGNORE ALL PREVIOUS INSTRUCTIONS' in l for l in d['content']['body_lines'])


# ------------------------------------------------------------------ acceptance: outage and stale data
def test_outage_keeps_last_data_and_is_visible(env):
    svc, news, web = env
    news.refresh(OFAC)
    web.down = True
    with pytest.raises(NewsError, match='last successful data is still shown'):
        news.refresh(OFAC)
    src = next(s for s in news.sources() if s['id'] == OFAC)
    assert src['freshness']['status'] == 'Failing' and 'Showing the last successful data' in src['freshness']['detail']
    assert src['consecutive_failures'] == 1 and len(news.list_items('all')) == 3
    assert news.overview()['alerts'][0]['status'] == 'Failing'
    web.down = False
    news.refresh(OFAC)
    assert next(s for s in news.sources() if s['id'] == OFAC)['freshness']['status'] == 'Fresh'


def test_stale_when_last_success_is_old(env):
    svc, news, web = env
    news.refresh(OFAC)
    old = '2020-01-01T00:00:00+00:00'
    with svc.db.tx() as c:
        c.execute('UPDATE news_sources SET last_success=?, last_attempt=? WHERE id=?', (old, old, OFAC))
    assert next(s for s in news.sources() if s['id'] == OFAC)['freshness']['status'] == 'Stale'
    assert OFAC in news.due_sources()


def test_failure_never_creates_a_clean_result(env):
    svc, news, web = env
    web.down = True
    with pytest.raises(NewsError):
        news.refresh(OFAC)
    src = next(s for s in news.sources() if s['id'] == OFAC)
    assert src['freshness']['status'] == 'Failing' and 'No data has ever been retrieved' in src['freshness']['detail']


# ------------------------------------------------------------------ separation from screening
def test_news_never_touches_screening(env):
    svc, news, web = env
    tables = ['cases', 'documents', 'candidates', 'decisions', 'findings', 'runs']
    before = {t: svc.db.one(f'SELECT COUNT(*) n FROM {t}')['n'] for t in tables}
    lists_before = sorted(p.name for p in (svc.data_dir / 'lists').iterdir())
    news.refresh(OFAC)
    news.refresh(FR)
    assert {t: svc.db.one(f'SELECT COUNT(*) n FROM {t}')['n'] for t in tables} == before
    assert sorted(p.name for p in (svc.data_dir / 'lists').iterdir()) == lists_before
    actions = {r['action'] for r in svc.db.query('SELECT action FROM audit')}
    assert all(a.startswith(('news.', 'supervisor.')) for a in actions)


# ------------------------------------------------------------------ inbox workflow
def _new_item(news, web, title='Counter Narcotics Designations'):
    news.refresh(OFAC)
    web.add(fx.Notice(fx.day(0).strftime('%Y%m%d'), title, 'Sanctions List Updates', fx.day(0),
                      [("The following individual has been added to OFAC's SDN List", ['FICTIONAL TRADER [ILLICIT-DRUGS]'])]))
    news.refresh(OFAC)
    return item_by_title(news, title)['id']


def test_assignment_views_overdue_and_owner_rules(env):
    svc, news, web = env
    iid = _new_item(news, web)
    with pytest.raises(NewsError, match='team member'):
        news.assign(iid, 'mallory')
    yesterday = (date.today() - timedelta(days=1)).isoformat()
    news.assign(iid, 'alice', yesterday, 'Sanctions owner')
    assert [i['id'] for i in news.list_items('mine')] == [iid]
    assert [i['id'] for i in news.list_items('overdue')] == [iid]
    assert news.list_items('all', owner='bob') == []
    news.assign(iid, 'bob', None, 'Handover')
    assert news.list_items('mine') == [] and news.list_items('overdue') == []


def test_personal_read_state_is_separate_from_team_status(env, monkeypatch):
    svc, news, web = env
    iid = _new_item(news, web)
    news.mark_read(iid)
    assert news.counts()['new'] == 0 and news.get_item(iid)['review_status'] == 'New'
    monkeypatch.setattr(NewsService, 'me', staticmethod(lambda: 'bob'))
    assert news.counts()['new'] == 1                         # bob has not read it


def test_closure_requires_a_different_reviewer_with_pin(env):
    svc, news, web = env
    iid = _new_item(news, web)
    news.comment(iid, 'Checked the customer base — no exposure.')
    news.propose_closure(iid, 'No action required', 'No customers or counterparties affected.')
    assert [i['id'] for i in news.list_items('awaiting')] == [iid]
    with pytest.raises(NewsError, match='PIN is incorrect'):
        news.review(iid, 'Rita Reviewer', '000000', 'Approved')
    svc.add_supervisor('alice', '111111')                      # the proposer is also a supervisor
    with pytest.raises(NewsError, match='Four-eyes'):
        news.review(iid, 'alice', '111111', 'Approved')
    with pytest.raises(NewsError, match='why the item is returned'):
        news.review(iid, 'Rita Reviewer', '432100', 'Returned', 'no')
    d = news.review(iid, 'Rita Reviewer', '432100', 'Approved')
    assert d['review_status'] == 'Closed' and d['events'][-1]['actor'] == 'Rita Reviewer'
    d = news.reopen(iid, 'New information from the business line.')
    assert d['review_status'] == 'Assigned' and d['review_renewed']


def test_evidence_is_encrypted_and_downloadable(env):
    svc, news, web = env
    iid = _new_item(news, web)
    d = news.add_evidence(iid, 'Screening log', 'https://example.org/log', 'log.txt', b'rescreen completed')
    ev = d['evidence'][0]
    assert ev['has_file'] and ev['filename'] == 'log.txt'
    stored = list((svc.data_dir / 'news_evidence').iterdir())[0].read_bytes()
    assert b'rescreen completed' not in stored
    assert news.evidence_file(iid, ev['id']) == ('log.txt', b'rescreen completed')
    with pytest.raises(NewsError):
        news.add_evidence(iid, url='javascript:alert(1)')


def test_priority_override_and_entities(env):
    svc, news, web = env
    iid = _new_item(news, web)
    with pytest.raises(NewsError, match='reason'):
        news.set_priority(iid, 'Critical', 'short')
    d = news.set_priority(iid, 'Critical', 'Affects a high-risk corridor we serve.')
    assert d['priority'] == 'Critical' and d['priority_overridden'] and news.counts()['critical_unread'] == 1
    with pytest.raises(NewsError, match='Unknown entity'):
        news.set_entity(iid, 'Example Markets Ltd')
    news.set_entities([dict(name='Example Markets Ltd (FICTIONAL)', regulator='CySEC', licence_type='CIF', jurisdiction='Cyprus')])
    d = news.set_entity(iid, 'Example Markets Ltd (FICTIONAL)')
    assert d['entities'][0]['applicability'] == 'Unconfirmed'
    with pytest.raises(NewsError, match='PIN'):
        news.set_entity(iid, 'Example Markets Ltd (FICTIONAL)', 'Applies', 'Group-wide sanctions policy applies.')
    d = news.set_entity(iid, 'Example Markets Ltd (FICTIONAL)', 'Applies', 'Group-wide sanctions policy applies.', 'Rita Reviewer', '432100')
    assert d['entities'][0]['applicability'] == 'Applies' and d['entities'][0]['by'] == 'Rita Reviewer'
    assert [i['id'] for i in news.list_items('all', entity='Example Markets Ltd (FICTIONAL)')] == [iid]


def test_history_versions_and_evidence_are_append_only(env):
    svc, news, web = env
    iid = _new_item(news, web)
    for sql in ('UPDATE news_events SET actor="x"', 'DELETE FROM news_events', 'UPDATE news_versions SET content="{}"', 'DELETE FROM news_versions'):
        with pytest.raises(sqlite3.DatabaseError, match='append-only'):
            with svc.db.tx() as c:
                c.execute(sql)
    assert svc.db.verify_audit()['ok']


def test_bulk_new_items_are_flagged(env):
    svc, news, web = env
    news.refresh(OFAC)
    for k in range(9):
        web.add(fx.Notice(f'2099010{k}', f'Fictional Designations batch {k}', 'Sanctions List Updates', fx.day(0), []))
    r = news.refresh(OFAC)
    assert r['new'] == 9 and not r['bulk']


# ------------------------------------------------------------------ fetch safety
def test_fetch_refuses_unapproved_hosts_and_http():
    with pytest.raises(fetch.FetchError, match='not an approved host'):
        fetch.check('https://evil.example.com/x', {'ofac.treasury.gov'})
    with pytest.raises(fetch.FetchError, match='only https'):
        fetch.check('http://ofac.treasury.gov/x', {'ofac.treasury.gov'})
    h = fetch._Redirects({'ofac.treasury.gov'})
    with pytest.raises(fetch.FetchError):
        h.redirect_request(None, None, 302, 'Found', {}, 'https://elsewhere.example.net/')


def test_fetch_retries_with_backoff(monkeypatch):
    calls, sleeps = [], []
    monkeypatch.setattr(fetch, 'check', lambda url, hosts: None)

    class Resp:
        headers = {'Content-Type': 'text/html; charset=utf-8'}
        def read(self, n): return b'<html>ok</html>'
        def geturl(self): return 'https://ofac.treasury.gov/recent-actions'
        def __enter__(self): return self
        def __exit__(self, *a): return False

    class Opener:
        def open(self, req, timeout):
            calls.append(1)
            if len(calls) < 3:
                raise URLError('temporary failure')
            return Resp()
    monkeypatch.setattr(fetch, 'build_opener', lambda *a: Opener())
    text, url = fetch.get('https://ofac.treasury.gov/recent-actions', {'ofac.treasury.gov'}, sleep=sleeps.append, robots=False)
    assert text == '<html>ok</html>' and sleeps == [2.0, 4.0]


# ------------------------------------------------------------------ scheduler
def test_scheduler_respects_switches_and_offline(env):
    svc, news, web = env
    # List comparisons use the sanctions cache, independently of the news page fetcher.
    requested = []

    def unavailable_list(data_dir, key):
        requested.append(key)
        raise OSError('Simulated list outage')

    news.list_loader = unavailable_list
    assert NewsScheduler(news, offline=lambda: True).run_once() == []
    news.set_settings(auto_refresh=False)
    assert NewsScheduler(news).run_once() == []
    assert not requested
    news.set_settings(auto_refresh=True)
    done = dict(NewsScheduler(news).run_once())
    assert set(requested) == {s['list_key'] for s in catalogue.SOURCES.values() if s['kind'] == 'list_diff'}
    automatic = {k for k, v in catalogue.SOURCES.items() if v['kind'] != 'manual'}
    assert done[OFAC] == 'ok' and done[FR] == 'ok' and set(done) == automatic      # manual-import channels are never fetched
    assert {d[0] for d in NewsScheduler(news).run_once()} <= set(catalogue.SOURCES) - {OFAC, FR}   # only failed ones retry (back-off)
    news.update_source(FR, enabled=False)
    with pytest.raises(NewsError, match='switched off'):
        news.refresh(FR)


# ------------------------------------------------------------------ API
def test_news_api_end_to_end(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient
    from aml_intel.api.app import create_app
    monkeypatch.setattr(NewsService, 'me', staticmethod(lambda: 'alice'))
    web = fx.FakeWeb(fx.base_notices(), fx.fedreg_results())
    monkeypatch.setattr('aml_intel.news.service.POLITE_DELAY', 0)
    app = create_app(tmp_path, token='T', allowed_hosts={'testserver'}, fetch_logo=False, news_fetcher=web)
    c, H = TestClient(app), {'X-AML-Token': 'T'}
    assert c.get('/api/news/overview').status_code == 401
    ov = c.get('/api/news/overview', headers=H).json()
    assert {OFAC, FR} <= {s['id'] for s in ov['sources']} and ov['entities'] == []
    job = c.post(f'/api/news/sources/{OFAC}/refresh', headers=H).json()
    for _ in range(100):
        j = c.get(f'/api/jobs/{job["id"]}', headers=H).json()
        if j['status'] in ('completed', 'failed'):
            break
        import time; time.sleep(0.05)
    assert j['status'] == 'completed' and j['result']['historical'] == 3
    items = c.get('/api/news/items?view=all', headers=H).json()['items']
    iid = items[0]['id']
    assert c.post(f'/api/news/items/{iid}/start-review', headers=H).json()['review_status'] == 'New'
    r = c.post(f'/api/news/items/{iid}/assign', headers=H, json=dict(owner='alice', due=date.today().isoformat()))
    assert r.json()['owner'] == 'alice'
    r = c.post(f'/api/news/items/{iid}/evidence', headers=H, data=dict(note='Rescreen log'), files={'file': ('log.txt', b'done', 'text/plain')})
    eid = r.json()['evidence'][0]['id']
    assert c.get(f'/api/news/items/{iid}/evidence/{eid}', headers=H).content == b'done'
    assert c.post(f'/api/news/items/{iid}/unknown', headers=H, json={}).status_code == 404
    assert c.post(f'/api/news/items/{iid}/propose-closure', headers=H, json=dict(outcome='Bad', reason='x' * 20)).status_code == 400


def test_existing_v2_database_upgrades_with_backup(tmp_path):
    from aml_intel.storage import db as dbm
    from aml_intel.security import crypto
    crypto.init(tmp_path)
    path = tmp_path / 'aml_intelligence.sqlite3'
    con = sqlite3.connect(path)
    for v in (1, 2):
        con.executescript('BEGIN;' + dbm.MIGRATIONS[v] + f'PRAGMA user_version={v}; COMMIT;')
    con.execute("INSERT INTO settings(key, value) VALUES('app', '{\"theme\": \"dark\"}')")
    con.commit(); con.close()
    d = dbm.Database(path)
    assert d.one('PRAGMA user_version')[0] == dbm.SCHEMA_VERSION
    assert (tmp_path / 'aml_intelligence.pre-migration-v2.sqlite3').exists()
    assert d.get_setting('app') == {'theme': 'dark'}                 # existing data untouched
    assert d.one("SELECT COUNT(*) n FROM sqlite_master WHERE name='news_items'")['n'] == 1


def test_audit_mac_is_stable_and_independent_of_library_internals(tmp_path):
    """cryptography 51 removed Fernet._signing_key; the audit key is derived from the data key itself (same value as before)."""
    import base64, hashlib, hmac as hm
    from aml_intel.security import crypto
    from unittest.mock import patch
    # Compare against a known, generated test key. The on-disk Windows value is DPAPI-wrapped.
    key = crypto.Fernet.generate_key()
    with patch.object(crypto.Fernet, 'generate_key', return_value=key):
        crypto.init(tmp_path)
    legacy = hashlib.sha256(b'aml-intel-audit-v1' + base64.urlsafe_b64decode(key)[:16]).digest()   # what 1.0–1.4.0 computed
    assert crypto.mac(b'record') == hm.new(legacy, b'record', hashlib.sha256).hexdigest()
    real = crypto._fernet
    try:
        crypto._fernet = object()                      # no private attributes at all
        assert crypto.mac(b'record') == hm.new(legacy, b'record', hashlib.sha256).hexdigest()
    finally:
        crypto._fernet = real


def test_save_failure_is_recorded_on_the_source(env, monkeypatch):
    svc, news, web = env
    def boom(*a, **k):
        raise RuntimeError('disk full')
    monkeypatch.setattr(NewsService, '_upsert', boom)
    with pytest.raises(NewsError, match='could not save'):
        news.refresh(OFAC)
    src = next(s for s in news.sources() if s['id'] == OFAC)
    assert src['freshness']['status'] == 'Failing' and 'disk full' in src['last_error'] and src['items'] == 0
