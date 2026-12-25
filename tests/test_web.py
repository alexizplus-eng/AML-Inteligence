"""Web version (AML_MODE=web): accounts, roles, MFA, sessions, CSRF, HTTPS, audit IP, disclosure before external requests.
All accounts and data are FICTIONAL."""
import time

import pytest
from fastapi.testclient import TestClient

from aml_intel.api.app import create_app
from aml_intel.webauth import Accounts, AuthError, hash_password, totp, totp_match, verify_password

PW = 'Correct-Horse-Battery-9'


def make(tmp_path, monkeypatch, **env):
    for k, v in env.items():
        monkeypatch.setenv(k, v)
    app = create_app(tmp_path, allowed_hosts={'testserver'}, fetch_logo=False, mode='web')
    for u, r in (('anna', 'Analyst'), ('rita', 'Reviewer'), ('adam', 'Admin')):
        app.state.accounts.create_user(u, r, PW, f'{u.title()} (FICTIONAL)', actor='test', must_change=False)
    return app


def login(app, user='anna', pw=PW, code=None, base='https://testserver'):
    c = TestClient(app, base_url=base)
    r = c.post('/api/auth/login', json=dict(username=user, password=pw, code=code))
    assert r.status_code == 200, r.text
    c.headers['X-AML-CSRF'] = r.json()['csrf']
    return c


def test_password_hash_and_totp_basics():
    h = hash_password(PW)
    assert h.startswith('scrypt$') and PW not in h and verify_password(PW, h) and not verify_password(PW + 'x', h)
    secret = 'JBSWY3DPEHPK3PXP'
    t = 1_765_000_000
    code = totp(secret, t)
    c = totp_match(secret, code, at=t)
    assert c and totp_match(secret, code, last_counter=c, at=t) is None             # one use only
    assert totp_match(secret, totp(secret, t - 30), at=t) and not totp_match(secret, totp(secret, t - 90), at=t)


def test_sign_in_session_csrf_and_logout(tmp_path, monkeypatch):
    app = make(tmp_path, monkeypatch)
    anon = TestClient(app, base_url='https://testserver')
    st = anon.get('/api/auth/status').json()
    assert st['mode'] == 'web' and st['user'] is None and not st['first_run']
    assert anon.get('/api/cases').status_code == 401
    for path in ('/AML_Intelligence.html', '/index.html'):
        page = anon.get(path)
        assert page.status_code == 200 and 'aml-mode" content="web"' in page.text
        assert '__AML_' not in page.text
        assert anon.get('/api/cases').status_code == 401
    assert anon.get('/unrecognised.html').status_code == 404
    assert anon.get('/').status_code == 200 and 'aml-mode" content="web"' in anon.get('/').text   # the sign-in page itself is public
    c = login(app)
    assert c.get('/api/auth/status').json()['user']['role'] == 'Analyst'
    assert c.get('/api/cases').status_code == 200
    no_csrf = TestClient(app, base_url='https://testserver', cookies=c.cookies)
    assert no_csrf.post('/api/demo/load').status_code == 403                                     # CSRF header required
    assert c.post('/api/demo/load').status_code == 200
    ck = c.cookies.jar
    assert any(x.name == 'aml_session' and x.secure for x in ck)
    c.post('/api/auth/logout')
    assert TestClient(app, base_url='https://testserver', cookies={'aml_session': 'stolen'}).get('/api/cases').status_code == 401


def test_lockout_after_five_failures(tmp_path, monkeypatch):
    app = make(tmp_path, monkeypatch)
    c = TestClient(app, base_url='https://testserver')
    for _ in range(5):
        assert c.post('/api/auth/login', json=dict(username='anna', password='wrong-password-123')).status_code == 401
    r = c.post('/api/auth/login', json=dict(username='anna', password=PW))
    assert r.status_code == 423 and 'locked' in r.json()['detail']
    assert c.post('/api/auth/login', json=dict(username='nobody', password=PW)).json()['detail'] == 'Wrong username or password.'


def test_roles(tmp_path, monkeypatch):
    app = make(tmp_path, monkeypatch)
    anna, rita, adam = login(app, 'anna'), login(app, 'rita'), login(app, 'adam')
    assert anna.put('/api/settings', json={'threshold': 0.9}).status_code == 403
    assert anna.get('/api/admin/users').status_code == 403 and anna.get('/api/audit').status_code == 403
    assert rita.get('/api/audit').status_code == 200 and rita.get('/api/admin/users').status_code == 403
    assert adam.put('/api/settings', json={'threshold': 0.9}).status_code == 200
    users = adam.get('/api/admin/users').json()
    assert {u['username'] for u in users['users']} == {'anna', 'rita', 'adam'} and users['sessions']
    new = adam.post('/api/admin/users', json=dict(username='nora', role='Analyst', password='Temporary-Pass-123', display_name='Nora (FICTIONAL)')).json()
    assert new['must_change_pw']
    nora = login(app, 'nora', 'Temporary-Pass-123')
    r = nora.get('/api/cases')
    assert r.status_code == 403 and r.json()['code'] == 'password_change_required'
    assert nora.post('/api/auth/password', json=dict(old='Temporary-Pass-123', new='short')).status_code == 400
    assert nora.post('/api/auth/password', json=dict(old='Temporary-Pass-123', new='Own-Secret-Phrase-77')).status_code == 200
    assert nora.get('/api/cases').status_code == 200
    me = next(u for u in users['users'] if u['username'] == 'adam')
    assert adam.patch(f'/api/admin/users/{me["id"]}', json=dict(role='Analyst')).status_code == 400   # cannot demote yourself
    assert adam.post('/api/shutdown').status_code == 403                                             # not in the web version


def test_mfa_setup_login_and_required_policy(tmp_path, monkeypatch):
    app = make(tmp_path, monkeypatch, AML_REQUIRE_MFA='true')
    c = login(app)
    r = c.get('/api/cases')
    assert r.status_code == 403 and r.json()['code'] == 'mfa_setup_required'
    setup = c.post('/api/auth/mfa/begin').json()
    secret = setup['secret'].replace(' ', '')
    assert setup['uri'].startswith('otpauth://totp/') and (setup['qr_svg'] or '').startswith('<svg')
    assert c.post('/api/auth/mfa/confirm', json=dict(code='000000')).status_code == 400
    assert c.post('/api/auth/mfa/confirm', json=dict(code=totp(secret))).status_code == 200
    assert c.get('/api/cases').status_code == 200
    fresh = TestClient(app, base_url='https://testserver')
    r = fresh.post('/api/auth/login', json=dict(username='anna', password=PW))
    assert r.status_code == 401 and r.json()['code'] == 'mfa_required'
    later = totp(secret, time.time() + 30)                          # next code (the current one was used to confirm)
    assert fresh.post('/api/auth/login', json=dict(username='anna', password=PW, code=later)).status_code == 200
    again = TestClient(app, base_url='https://testserver')
    assert again.post('/api/auth/login', json=dict(username='anna', password=PW, code=later)).status_code == 401   # replay refused
    assert c.post('/api/auth/mfa/disable', json=dict(password=PW)).status_code == 400                           # required by policy


def test_idle_timeout(tmp_path, monkeypatch):
    app = make(tmp_path, monkeypatch, AML_SESSION_MINUTES='5')
    c = login(app)
    with app.state.svc.db.tx() as cx:
        cx.execute("UPDATE web_sessions SET last_seen='2026-01-01T00:00:00+00:00'")
    r = c.get('/api/cases')
    assert r.status_code == 401 and r.json()['code'] == 'login_required'


def test_https_required_except_localhost_and_proxy_headers(tmp_path, monkeypatch):
    app = make(tmp_path, monkeypatch, AML_TRUSTED_PROXIES='testclient')
    plain = TestClient(app, base_url='http://testserver')
    assert plain.get('/api/health').status_code == 403
    via_proxy = TestClient(app, base_url='http://testserver', headers={'X-Forwarded-Proto': 'https', 'X-Forwarded-For': '198.51.100.7, 203.0.113.9'})
    r = via_proxy.post('/api/auth/login', json=dict(username='anna', password=PW))
    assert r.status_code == 200 and r.headers.get('strict-transport-security')
    row = app.state.svc.db.one("SELECT * FROM audit WHERE action='auth.login' ORDER BY id DESC LIMIT 1")
    assert row['actor'] == 'anna' and row['ip'] == '203.0.113.9'
    local = create_app(tmp_path / 'l', allowed_hosts={'localhost'}, fetch_logo=False, mode='web')
    assert TestClient(local, base_url='http://localhost').get('/api/health').status_code == 200


def test_audit_chain_with_ip_and_user(tmp_path, monkeypatch):
    app = make(tmp_path, monkeypatch)
    c = login(app)
    cid = c.post('/api/demo/load').json()['case_id']
    rows = app.state.svc.db.query('SELECT * FROM audit WHERE actor=? AND ip IS NOT NULL', ('anna',))
    assert rows and app.state.svc.db.verify_audit()['ok']
    assert cid


def test_disclosure_is_required_and_bound_to_the_request(tmp_path, monkeypatch):
    app = make(tmp_path, monkeypatch)
    c = login(app)
    cid = c.post('/api/demo/load').json()['case_id']
    case = c.get(f'/api/cases/{cid}').json()
    kid = case['candidates'][0]['id']
    r = c.post(f'/api/cases/{cid}/research', json=dict(candidate_ids=[kid], sources=['Wikidata'], consent=True))
    assert r.status_code == 400 and 'confirm' in r.json()['detail']                                   # consent tick alone is not enough
    preview = c.post('/api/disclosure/preview', json=dict(action='research', case_id=cid, params=dict(candidate_ids=[kid], sources=['Wikidata', 'UN News RSS'])))
    assert preview.status_code == 200, preview.text
    p = preview.json()
    wd = next(i for i in p['items'] if i['destination'] == 'Wikidata')
    rss = next(i for i in p['items'] if i['destination'] == 'UN News RSS')
    assert wd['hosts'] == ['www.wikidata.org'] and wd['personal'] and wd['data'] and all(d['field'] == 'search name' for d in wd['data'])
    assert wd['data'][0]['value'] == 'Alexandra Maria KONSTANTINOU'
    assert not rss['personal'] and rss['data'] == []
    r = c.post(f'/api/cases/{cid}/research', json=dict(candidate_ids=[kid], sources=['Wikidata'], disclosure_id=p['id']))
    assert r.status_code == 400 and 'differs' in r.json()['detail']                                   # parameters changed after confirming
    other = login(app, 'rita')
    p2 = c.post('/api/disclosure/preview', json=dict(action='sanctions', case_id=cid, params=dict(sources=None))).json()
    assert p2['nothing_personal_sent'] and 'locally' in p2['note']
    assert other.post(f'/api/cases/{cid}/sanctions', json=dict(disclosure_id=p2['id'])).status_code == 400   # another user's confirmation
    audit = app.state.svc.db.query("SELECT * FROM audit WHERE action='disclosure.accepted'")
    assert audit == []


def test_acceptance_demo_case_sanctions_and_pdf_report(tmp_path, monkeypatch):
    """Acceptance A: sign in, open the demo case, run sanctions screening (after the disclosure), export a PDF report."""
    app = make(tmp_path, monkeypatch)
    adam = login(app, 'adam')
    adam.put('/api/settings', json={'offline_mode': True})        # no list downloads in the test; real lists show as unavailable
    c = login(app)
    cid = c.post('/api/demo/load').json()['case_id']
    assert c.get(f'/api/cases/{cid}').json()['is_demo']
    assert c.post(f'/api/cases/{cid}/sanctions', json={}).status_code == 400                       # no disclosure → refused
    p = c.post('/api/disclosure/preview', json=dict(action='sanctions', case_id=cid, params=dict(sources=None))).json()
    j = c.post(f'/api/cases/{cid}/sanctions', json=dict(disclosure_id=p['id'])).json()
    for _ in range(200):
        j = c.get(f'/api/jobs/{j["id"]}').json()
        if j['status'] not in ('queued', 'running'):
            break
        time.sleep(0.05)
    assert j['status'] == 'completed' and j['result']['complete'] is False                          # real lists offline → INCOMPLETE, never clear
    pdf = c.get(f'/api/cases/{cid}/report?format=pdf')
    assert pdf.status_code == 200 and pdf.content[:5] == b'%PDF-'
    acts = [r['action'] for r in app.state.svc.db.query("SELECT action FROM audit WHERE actor='anna'")]
    assert 'disclosure.accepted' in acts and 'auth.login' in acts
    row = app.state.svc.db.one("SELECT * FROM audit WHERE action='disclosure.accepted'")
    assert row['ip'] and 'values_sha256' in row['detail']


def test_desktop_mode_unchanged(tmp_path):
    app = create_app(tmp_path, token='T', allowed_hosts={'testserver'}, fetch_logo=False, mode='desktop')
    c = TestClient(app)
    assert c.get('/api/cases').status_code == 401 and c.get('/api/cases', headers={'X-AML-Token': 'T'}).status_code == 200
    assert c.get('/api/auth/status', headers={'X-AML-Token': 'T'}).json()['mode'] == 'desktop'


def test_quick_search_inside_the_app_is_audited(tmp_path, monkeypatch):
    """The Quick Search page is served by the app with its own strict policy; each opened search is written to the audit trail."""
    app = make(tmp_path, monkeypatch)
    c = login(app)
    r = c.get('/quick-search.html')
    assert r.status_code == 200 and 'AML Quick Search' in r.text
    csp = r.headers['content-security-policy']
    assert "connect-src 'none'" in csp and "frame-ancestors 'self'" in csp and "default-src 'none'" in csp
    cid = c.post('/api/demo/load').json()['case_id']
    url = 'https://www.bing.com/search?q=%22Jane+Fictional%22'
    assert c.post('/api/quicksearch/opened', json=dict(url=url, label='Bing', name='Jane Fictional', kind='individual', country='CY', case_id=cid)).json()['ok']
    assert c.post('/api/quicksearch/opened', json=dict(url='javascript:alert(1)', label='x')).status_code == 400
    row = app.state.svc.db.query("SELECT * FROM audit WHERE action='manual_search.opened'")
    assert len(row) == 1 and row[0]['actor'] == 'anna' and row[0]['case_id'] == cid and row[0]['ip'] and 'www.bing.com' in row[0]['detail']
    assert 'Jane' not in row[0]['detail'] and 'Fictional' not in row[0]['detail'] and 'searched_name_sha256' in row[0]['detail']   # no personal data in the audit trail
    assert app.state.svc.db.verify_audit()['ok']
    anon = TestClient(app, base_url='https://testserver')
    assert anon.post('/api/quicksearch/opened', json=dict(url=url)).status_code == 401      # only signed-in users can write to the audit trail
