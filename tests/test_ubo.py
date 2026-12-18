"""UBO Check — registers (with recorded-shape fixtures of the official APIs), analysis, screening, review, sign-off, report, API."""
import time

import pytest
from fastapi.testclient import TestClient

from aml_intel import ubo_registers as reg
from aml_intel.api.app import create_app
from aml_intel.demo import ubo_demo
from aml_intel.services import Invalid, Services
from aml_intel.ubo import UboService, fmt_range

PW = 'Correct-Horse-Battery-9'
NAMES = ('Georgiou', 'Whitfield', 'Andreou', 'Brennan', 'Harbourline', 'Fictional Root', 'Jane Owner', 'Sub Owner')


# ------------------------------------------------------------------ registers
def test_register_helpers():
    assert reg.ch_number('123') == '00000123' and reg.ch_number('sc 1234') == 'SC001234' and reg.ch_number('x!') is None
    assert reg.band(['ownership-of-shares-25-to-50-percent', 'voting-rights-75-to-100-percent']) == [25.0, 50.0]
    assert reg.band(['ownership-of-shares-75-to-100-percent-as-trust']) == [75.0, 100.0]
    assert reg.band(['significant-influence-or-control']) is None
    assert reg.voting_band(['voting-rights-50-to-75-percent']) == [50.0, 75.0]
    assert not reg._uk({'country_registered': 'Ukraine'}) and reg._uk({'country_registered': 'England And Wales'})
    m = reg.manual_registry('CY', 'Fictional Ltd')
    assert m['status'] == 'Manual search' and m['links'][0]['url'].startswith('https://')
    assert 'No verified registry address' in reg.manual_registry('TO', 'Fictional Ltd')['message']     # never guessed


def fake_ch(calls):
    """Responses shaped like the Companies House Public Data API (fictional companies and people)."""
    data = {
        '/company/00000001': {'company_name': 'FICTIONAL ROOT LTD', 'company_status': 'active', 'type': 'ltd', 'jurisdiction': 'england-wales'},
        '/company/00000001/persons-with-significant-control?items_per_page=100': {'items': [
            {'kind': 'individual-person-with-significant-control', 'name': 'Ms Jane Owner', 'date_of_birth': {'month': 5, 'year': 1980},
             'nationality': 'British', 'country_of_residence': 'England', 'natures_of_control': ['ownership-of-shares-50-to-75-percent'],
             'links': {'self': '/company/00000001/persons-with-significant-control/individual/abc1'}},
            {'kind': 'corporate-entity-person-with-significant-control', 'name': 'FICTIONAL SUB HOLDINGS LIMITED',
             'identification': {'country_registered': 'England', 'registration_number': '2', 'legal_form': 'Limited'},
             'natures_of_control': ['ownership-of-shares-25-to-50-percent'], 'links': {'self': '/x/corp1'}},
            {'kind': 'corporate-entity-person-with-significant-control', 'name': 'FOREIGN FICTIONAL SA',
             'identification': {'country_registered': 'Panama', 'registration_number': 'P-1'}, 'natures_of_control': ['right-to-appoint-and-remove-directors'],
             'links': {'self': '/x/corp2'}},
            {'kind': 'individual-person-with-significant-control', 'name': 'Mr Gone Away', 'ceased_on': '2020-01-01', 'natures_of_control': [],
             'links': {'self': '/x/gone'}}]},
        '/company/00000001/persons-with-significant-control-statements?items_per_page=100': {'items': []},
        '/company/00000002': {'company_name': 'FICTIONAL SUB HOLDINGS LIMITED'},
        '/company/00000002/persons-with-significant-control?items_per_page=100': {'items': [
            {'kind': 'individual-person-with-significant-control', 'name': 'Mr Sub Owner', 'date_of_birth': {'month': 1, 'year': 1975},
             'nationality': 'Greek', 'natures_of_control': ['ownership-of-shares-75-to-100-percent'], 'links': {'self': '/x/sub1'}}]},
        '/company/00000002/persons-with-significant-control-statements?items_per_page=100': {'items': [
            {'statement': 'psc-details-not-confirmed', 'notified_on': '2024-01-01'}]},
    }

    def http(url, headers=None):
        assert url.startswith(reg.CH_API) and headers['Authorization'].startswith('Basic ')
        path = url[len(reg.CH_API):]
        calls.append(path)
        return (200, data[path]) if path in data else (404, None)
    return http


def test_companies_house_layers_bands_and_foreign_company():
    calls = []
    r = reg.companies_house('1', 'test-key', http=fake_ch(calls))
    assert r['status'] == 'Completed' and r['company']['name'] == 'FICTIONAL ROOT LTD'
    names = {o['name']: o for o in r['owners']}
    assert 'Mr Gone Away' not in names                                     # ceased owners are not current ownership
    assert names['Ms Jane Owner']['share'] == [50.0, 75.0] and names['Ms Jane Owner']['dob'] == '1980-05'
    assert names['Mr Sub Owner']['parent'] == names['FICTIONAL SUB HOLDINGS LIMITED']['rid']      # layer followed
    assert 'outside the UK' in names['FOREIGN FICTIONAL SA']['layer_note']
    assert r['statements'] and '/company/00000002' in calls


def test_companies_house_not_configured_and_failures():
    assert reg.companies_house('1', None)['status'] == 'Not configured'
    assert reg.companies_house('bad!', 'k')['status'] == 'Not checked'

    def refused(url, headers=None):
        raise reg.RegisterError('HTTP 401 — the API key was refused (check it in API Management).')
    r = reg.companies_house('1', 'k', http=refused)
    assert r['status'] == 'Failed' and '401' in r['message']


def test_gleif_parents_and_reporting_exception():
    def http(url, headers=None):
        if url.endswith('/direct-parent'):
            return 200, {'data': {'id': 'PARENTLEI00000000001', 'attributes': {'entity': {'legalName': {'name': 'FICTIONAL PARENT AG'}, 'jurisdiction': 'DE'}}}}
        if url.endswith('/ultimate-parent'):
            return 404, None
        if url.endswith('/ultimate-parent-reporting-exception'):
            return 200, {'data': {'attributes': {'reason': 'NATURAL_PERSONS'}}}
        raise AssertionError(url)
    g = reg.gleif_parents('5299000000000000AB12', http=http)
    assert g['status'] == 'Completed' and g['owners'][0]['name'] == 'FICTIONAL PARENT AG'
    assert 'not a beneficial-ownership record' in g['owners'][0]['control'][0] and 'natural persons' in g['message']
    assert reg.gleif_parents('', http=http)['status'] == 'Not checked'


# ------------------------------------------------------------------ analysis
@pytest.fixture
def svc(tmp_path):
    s = Services(tmp_path)
    s.ubo = UboService(s)
    return s


def test_demo_analysis_comparison_layers_threshold(svc):
    u = svc.ubo
    uid = ubo_demo.load(u)
    u.fetch_registry(uid, None)
    rows = {r['name']: r for r in u.get(uid)['analysis']}
    assert rows['Maria Example Georgiou']['status'] == 'Matches'
    assert rows['Daniel Sample Whitfield']['status'] == 'Differs' and 'Date of birth' in rows['Daniel Sample Whitfield']['differences'][0]
    assert rows['Petros Fictional Andreou']['status'].startswith('Not visible on the register')
    assert fmt_range(rows['Petros Fictional Andreou']['effective_declared']) == '35 %'           # 35 % × 100 % through the layer
    assert rows['BRENNAN, Oliver Test']['status'].startswith('On the register only') and rows['BRENNAN, Oliver Test']['flag']['key'] == 'control'
    assert rows['Example Shell Trading LLC']['flag']['key'] == 'company'
    u.update(uid, {'threshold': 50})
    rows = {r['name']: r for r in u.get(uid)['analysis']}
    assert rows['Maria Example Georgiou']['flag']['key'] == 'below' and rows['Daniel Sample Whitfield']['flag']['key'] == 'below'


def test_declared_owner_validation_and_cycles(svc):
    u = svc.ubo
    uid = u.create(dict(name='Fictional Validation Ltd', jurisdiction='CY'))['id']
    with pytest.raises(Invalid):
        u.add_owner(uid, dict(kind='person', name='A B', share=150))
    c1 = u.add_owner(uid, dict(kind='company', name='Fictional Hold A Ltd', share=50))['declared'][0]['id']
    c2 = u.add_owner(uid, dict(kind='company', name='Fictional Hold B Ltd', share=100, parent=c1))['declared'][1]['id']
    with pytest.raises(Invalid):
        u.edit_owner(uid, c1, dict(kind='company', name='Fictional Hold A Ltd', share=50, parent=c2))     # A would own itself
    with pytest.raises(Invalid):
        u.remove_owner(uid, c1)                                                                         # B holds through A
    c = u.get(uid)
    assert c['registry_plan'] == []                                        # Cyprus: no official API → nothing sent
    assert not c['completeness']['complete'] and any('register has not been checked' in r for r in c['completeness']['reasons'])


def test_import_declared_owners_from_company_case(svc):
    cid = svc.create_case(dict(subject_type='corporate', full_name='Fictional Import Ltd', ubos='Jane Fictional (60%); Fictional Holdings Ltd 40 %'))['id']
    uid = svc.ubo.create(dict(name='Fictional Import Ltd', jurisdiction='GB'), case_id=cid)['id']
    r = svc.ubo.import_from_case(uid)
    kinds = {o['name']: (o['kind'], o['share']) for o in r['check']['declared']}
    assert r['added'] == 2 and kinds['Jane Fictional'] == ('person', 60.0) and kinds['Fictional Holdings Ltd'] == ('company', 40.0)
    ind = svc.create_case(dict(subject_type='individual', full_name='Fictional Person'))['id']
    with pytest.raises(Invalid):
        svc.ubo.create(dict(name='X Ltd'), case_id=ind)


def test_screening_review_signoff_reopen_report_and_audit(svc):
    from aml_intel.reports import ubo_report
    u = svc.ubo
    uid = ubo_demo.load(u)
    u.fetch_registry(uid, None)
    u.run_sanctions(uid, svc.data_dir, ['OFAC', 'UN', 'UK', 'EU'], 0.85, offline=True)          # real lists not stored → INCOMPLETE
    c = u.get(uid)
    hit = [f for f in c['findings'] if f['kind'] == 'sanctions']
    assert len(hit) == 1 and hit[0]['party_name'] == 'Example Shell Trading LLC' and hit[0]['simulated']
    assert all(not s['complete'] for s in c['screening'].values()) and not c['completeness']['complete']
    assert all(x in hit[0] for x in ('source', 'url', 'retrieved_at', 'snippet', 'status'))
    with pytest.raises(Invalid):
        u.sign_off(uid, c['conclusions'][0], 'All owners reviewed against declaration and register.')     # open sanctions finding
    with pytest.raises(Invalid):
        u.set_finding(uid, hit[0]['id'], 'False positive', 'short')
    u.set_finding(uid, hit[0]['id'], 'False positive', 'Fictional record; registration number and jurisdiction differ.')
    u.set_owner_review(uid, c['analysis'][0]['key'], 'Identity verified', 'Passport copy seen (fictional).')
    c = u.sign_off(uid, c['conclusions'][2], 'Date of birth differs from the register for one owner; procedure followed.')
    assert c['status'] == 'Signed off' and c['signoff']['complete'] is False and c['signoff']['incomplete_reasons']
    with pytest.raises(Invalid):
        u.add_owner(uid, dict(kind='person', name='Late Addition'))
    assert u.reopen(uid, 'Client sent new structure chart.')['status'] == 'In review'
    model = u.report_model(uid)
    pdf = ubo_report.to_pdf(model)
    assert pdf.startswith(b'%PDF') and len(pdf) > 3000
    details = ' '.join(r['detail'] for r in svc.db.query("SELECT detail FROM audit WHERE action LIKE 'ubo.%'"))
    assert not any(n in details for n in NAMES)                            # no personal data in the audit trail
    assert svc.db.verify_audit()['ok']


def test_register_owner_entered_by_hand_after_manual_search(svc):
    u = svc.ubo
    uid = u.create(dict(name='Fictional Cyprus Ltd', jurisdiction='CY'))['id']
    u.add_owner(uid, dict(kind='person', name='Jane Owner', share=60))
    with pytest.raises(Invalid):
        u.add_register_owner_manually(uid, dict(kind='person', name='Jane Owner', share=60))           # source required
    c = u.add_register_owner_manually(uid, dict(kind='person', name='Jane OWNER', share=60, source='https://www.companies.gov.cy/en/ — certificate of shareholders'))
    row = next(r for r in c['analysis'] if r['kind'] == 'person')
    assert row['status'] == 'Matches' and c['register_checked']


# ------------------------------------------------------------------ API (web version)
def make(tmp_path):
    app = create_app(tmp_path, allowed_hosts={'testserver'}, fetch_logo=False, mode='web')
    for u, r in (('anna', 'Analyst'), ('adam', 'Admin')):
        app.state.accounts.create_user(u, r, PW, f'{u.title()} (FICTIONAL)', actor='test', must_change=False)
    return app


def login(app, user='anna'):
    c = TestClient(app, base_url='https://testserver')
    r = c.post('/api/auth/login', json=dict(username=user, password=PW))
    c.headers['X-AML-CSRF'] = r.json()['csrf']
    return c


def wait(c, job):
    for _ in range(200):
        j = c.get(f"/api/jobs/{job['id']}").json()
        if j['status'] not in ('queued', 'running'):
            return j
        time.sleep(0.05)
    raise AssertionError('job did not finish')


def test_api_flow_disclosures_roles_and_report(tmp_path, monkeypatch):
    app = make(tmp_path)
    adam = login(app, 'adam')
    adam.put('/api/settings', json={'offline_mode': True})
    c = login(app)
    d = c.post('/api/ubo/demo').json()
    uid = d['id']
    assert d['is_demo'] and d['registry_plan'] == []
    assert wait(c, c.post(f'/api/ubo/{uid}/registry', json={}).json())['status'] == 'completed'      # demo: simulated register, nothing sent
    assert c.post(f'/api/ubo/{uid}/sanctions', json={}).status_code == 400                      # disclosure required
    p = c.post('/api/disclosure/preview', json=dict(action='ubo_sanctions', params=dict(check_id=uid))).json()
    assert p['nothing_personal_sent']
    assert wait(c, c.post(f'/api/ubo/{uid}/sanctions', json=dict(disclosure_id=p['id'])).json())['status'] == 'completed'
    p = c.post('/api/disclosure/preview', json=dict(action='ubo_research', params=dict(check_id=uid, sources=None))).json()
    sent = {f['value'] for x in p['items'] for f in x['data']}
    assert 'Maria Example Georgiou' in sent and 'Example Shell Trading LLC' not in sent and not p['nothing_personal_sent']     # people's names only
    assert c.post(f'/api/ubo/{uid}/research', json=dict(disclosure_id=p['id'])).status_code == 400   # offline mode
    # A real UK company: the company number goes to Companies House only after the disclosure.
    real = c.post('/api/ubo', json=dict(company=dict(name='Fictional Root Ltd', jurisdiction='GB', registration_number='1'), threshold=25)).json()
    assert real['registry_plan'][0]['hosts'] == ['api.company-information.service.gov.uk']
    assert c.post(f"/api/ubo/{real['id']}/registry", json={}).status_code == 400
    r = c.get(f'/api/ubo/{uid}/report.pdf')
    assert r.status_code == 200 and r.content.startswith(b'%PDF')
    assert c.delete(f'/api/ubo/{uid}').status_code == 403                                       # Analyst cannot delete
    assert adam.delete(f'/api/ubo/{uid}').json()['ok']
    assert any(x['action'] == 'disclosure.accepted' for x in adam.get('/api/audit?limit=100').json())


# ------------------------------------------------------------------ find a company by name only
def fake_find(url, headers=None):
    if url.startswith(reg.CH_API + '/search/companies?q=Fictional%20Harbour'):
        return 200, {'items': [{'title': 'FICTIONAL HARBOUR LIMITED', 'company_number': '09999999', 'company_status': 'active',
                                'address_snippet': '1 Example Street, London', 'date_of_creation': '2015-01-01'}]}
    if url.startswith(reg.GLEIF_API + '/lei-records?filter[fulltext]=Fictional%20Harbour'):
        return 200, {'data': [{'id': '5299FICTIONAL0000001', 'attributes': {'entity': {
            'legalName': {'name': 'FICTIONAL HARBOUR PUBLIC COMPANY LTD'}, 'jurisdiction': 'CY', 'registeredAs': 'HE 999', 'status': 'ACTIVE',
            'legalAddress': {'addressLines': ['1 Example Avenue'], 'city': 'Nicosia', 'country': 'CY'}}}},
            {'id': '5299FICTIONAL0000002', 'attributes': {'entity': {'legalName': {'name': 'OTHER UNRELATED HOLDINGS INC'}, 'jurisdiction': 'US-DE'}}}]}
    raise AssertionError(url)


def test_find_company_by_name_only():
    r = reg.find_company('Fictional Harbour', 'k', http=fake_find)
    assert r['sources']['Companies House']['status'] == 'Completed' and r['sources']['GLEIF (LEI index)']['status'] == 'Completed'
    names = [x['name'] for x in r['results']]
    assert names[-1] == 'OTHER UNRELATED HOLDINGS INC'                               # ranked by name similarity
    cy = next(x for x in r['results'] if x['jurisdiction'] == 'CY')
    assert cy['registration_number'] == 'HE 999' and cy['lei'] == '5299FICTIONAL0000001'
    assert next(x for x in r['results'] if x['name'].startswith('OTHER'))['jurisdiction'] == 'US-DE'
    uk = next(x for x in r['results'] if x['jurisdiction'] == 'GB')
    assert uk['registration_number'] == '09999999' and uk['url'].endswith('/company/09999999')
    no_key = reg.find_company('Fictional Harbour', None, http=fake_find)
    assert no_key['sources']['Companies House']['status'] == 'Not configured' and len(no_key['results']) == 2
    with pytest.raises(reg.RegisterError):
        reg.find_company('x', None, http=fake_find)


def test_find_company_api_needs_disclosure_and_sends_company_name_only(tmp_path, monkeypatch):
    app = make(tmp_path)
    c = login(app)
    assert c.post('/api/ubo/find', json=dict(name='Fictional Harbour')).status_code == 400          # disclosure first
    p = c.post('/api/disclosure/preview', json=dict(action='ubo_find', params=dict(name='Fictional Harbour'))).json()
    assert p['nothing_personal_sent'] and [x['hosts'] for x in p['items']] == [['api.gleif.org']]   # no Companies House key → GLEIF only
    monkeypatch.setattr(reg, 'http_json', fake_find)
    r = c.post('/api/ubo/find', json=dict(name='Fictional Harbour', disclosure_id=p['id'])).json()
    assert r['results'] and r['results'][0]['lei'] == '5299FICTIONAL0000001'
    det = ' '.join(x['detail'] for x in app.state.svc.db.query("SELECT detail FROM audit WHERE action='ubo.company_search'"))
    assert 'Harbour' not in det and 'query_sha256' in det
