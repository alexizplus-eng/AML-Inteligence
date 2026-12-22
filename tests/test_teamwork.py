"""1.9: memory of cleared hits, risk-based review, case owner and target date, customer register, My work."""
import io

import pytest
from fastapi.testclient import TestClient

from aml_intel import workqueue
from aml_intel.api.app import create_app
from aml_intel.services import Invalid
from aml_intel.storage import db as dbmod
from helpers import PERSON, services

CUSTOMER = dict(PERSON, customer_ref='ACC-0001')
LISTED = {'dob': '1970', 'nationality': 'British', 'reference_id': 'EX-555'}
FP = 'Customer full date of birth and occupation exclude the listed person.'


@pytest.fixture
def s(tmp_path):
    return services(tmp_path)


def two_alerts(s, listed=LISTED):
    a = s.create_case(CUSTOMER)['id']
    ka = s.add_manual_candidate(a, 'John Example Listed', dict(LISTED))
    b = s.create_case(CUSTOMER, allow_duplicate=True)['id']
    kb = s.add_manual_candidate(b, 'John Example Listed', dict(listed))
    return a, ka, b, kb


def test_cleared_hit_is_offered_on_the_next_alert_and_reused_by_the_analyst(s):
    a, ka, b, kb = two_alerts(s)
    assert s.get_candidate(b, kb['id'])['prior_clearance'] is None          # nothing cleared yet
    s.save_decision(a, ka['id'], 'False Positive', FP)
    pc = s.get_candidate(b, kb['id'])['prior_clearance']
    assert pc['status'] == 'unchanged' and pc['case_ref'] and pc['rationale'] == FP
    assert s.get_candidate(b, kb['id'])['decision'] is None                 # never closed automatically
    k = s.reuse_clearance(b, kb['id'], pc['id'])
    assert k['decision']['decision'] == 'False Positive' and 'Previously excluded on' in k['decision']['rationale']
    assert k['decision']['reused_clearance'] == pc['id']
    acts = [r['action'] for r in s.audit_log()]
    assert 'clearance.reused' in acts and s.db.verify_audit()['ok']


def test_changed_record_must_be_reviewed_again(s):
    a, ka, b, kb = two_alerts(s, listed=dict(LISTED, dob='1970-02-20'))
    s.save_decision(a, ka['id'], 'False Positive', FP)
    pc = s.get_candidate(b, kb['id'])['prior_clearance']
    assert pc['status'] == 'changed' and pc['changed'] == ['date of birth']
    with pytest.raises(Invalid, match='changed'):
        s.reuse_clearance(b, kb['id'], pc['id'])


def test_clearance_is_for_the_same_customer_and_record_only(s):
    a = s.create_case(CUSTOMER)['id']
    ka = s.add_manual_candidate(a, 'John Example Listed', dict(LISTED))
    s.save_decision(a, ka['id'], 'False Positive', FP)
    other_customer = s.create_case(dict(PERSON, full_name='Another Person', customer_ref='ACC-0002'))['id']
    k1 = s.add_manual_candidate(other_customer, 'John Example Listed', dict(LISTED))
    assert s.get_candidate(other_customer, k1['id'])['prior_clearance'] is None
    same_customer = s.create_case(CUSTOMER, allow_duplicate=True)['id']
    k2 = s.add_manual_candidate(same_customer, 'John Example Listed', dict(LISTED, reference_id='EX-999'))   # a different listed record
    assert s.get_candidate(same_customer, k2['id'])['prior_clearance'] is None


def test_returned_superseded_or_revoked_clearances_are_not_offered(s):
    a, ka, b, kb = two_alerts(s)
    s.add_supervisor('Maria Supervisor', 'pin-123456')
    s.set_four_eyes(True, ['False Positive'])
    d = s.save_decision(a, ka['id'], 'False Positive', FP)['decision']
    assert s.get_candidate(b, kb['id'])['prior_clearance']['review_status'] == 'Awaiting supervisor approval'
    s.review_decision(a, d['id'], 'Maria Supervisor', 'pin-123456', 'Returned to analyst', 'Occupation not evidenced in the file.')
    assert s.get_candidate(b, kb['id'])['prior_clearance'] is None          # returned → not offered
    s.set_four_eyes(False, [])
    s.save_decision(a, ka['id'], 'False Positive', FP + ' Payslip added.')
    pc = s.get_candidate(b, kb['id'])['prior_clearance']
    assert pc
    s.save_decision(a, ka['id'], 'Possible Match', 'New adverse media article names the same employer.')
    assert s.get_candidate(b, kb['id'])['prior_clearance'] is None          # superseded by a later decision
    s.save_decision(a, ka['id'], 'False Positive', FP)
    pc = s.get_candidate(b, kb['id'])['prior_clearance']
    with pytest.raises(Invalid):
        s.clearances.revoke(pc['id'], 'short')
    s.clearances.revoke(pc['id'], 'Provider merged two records; clear each alert again.')
    assert s.get_candidate(b, kb['id'])['prior_clearance'] is None
    assert 'Provider merged' not in ' '.join(r['detail'] for r in s.audit_log())   # reasons stay out of the audit text


def test_clearance_keys_hold_no_personal_data(s):
    a, ka, b, kb = two_alerts(s)
    s.save_decision(a, ka['id'], 'False Positive', FP)
    row = dict(s.db.one('SELECT customer_key, record_key, record_fp, analyst FROM clearances'))
    blob = ' '.join(str(v) for v in row.values())
    for secret in ('ACC-0001', 'John', 'Example', '1970', 'EX-555'):
        assert secret not in blob


def test_reuse_all_in_a_case(s):
    a, ka, b, kb = two_alerts(s)
    kb2 = s.add_manual_candidate(b, 'Jane Other Listed', {'reference_id': 'EX-777'})
    s.save_decision(a, ka['id'], 'False Positive', FP)
    r = s.reuse_all_clearances(b)
    assert r['reused'] == [kb['id']] and s.get_candidate(b, kb2['id'])['decision'] is None


def test_risk_based_review_policy(s, monkeypatch):
    cid = s.create_case(PERSON)['id']
    s.add_supervisor('Maria Supervisor', 'pin-123456')
    s.set_four_eyes(True, ['Positive Match', 'False Positive', 'Escalated'], risk_based=True, sample_rate=0)
    k = s.add_manual_candidate(cid, 'A Listed')
    assert s.save_decision(cid, k['id'], 'False Positive', FP)['decision']['review_status'] == 'Not required'   # low risk, no sample
    assert s.save_decision(cid, k['id'], 'Escalated', 'Escalated to the compliance officer.')['decision']['review_reason'] == 'Decision type'
    with pytest.raises(Invalid):
        s.set_risk_level(cid, 'High', 'short')
    s.set_risk_level(cid, 'High', 'PEP relative, high-risk jurisdiction.')
    d = s.save_decision(cid, k['id'], 'False Positive', FP)['decision']
    assert d['review_status'] == 'Awaiting supervisor approval' and d['review_reason'] == 'High-risk customer'
    s.set_risk_level(cid, 'Low', 'Reassessed after EDD, documents on file.')
    s.set_four_eyes(True, ['False Positive'], risk_based=True, sample_rate=100)
    d = s.save_decision(cid, k['id'], 'False Positive', FP)['decision']
    assert d['review_reason'] == 'Random quality sample (100%)'
    assert s.risk_history(cid)[0]['reason'].startswith('PEP relative')
    assert 'PEP relative' not in ' '.join(r['detail'] for r in s.audit_log(cid))
    with pytest.raises(Invalid):
        s.set_four_eyes(True, [], risk_based=True, sample_rate=150)


def test_my_work_routes_to_pending_records(s):
    cid = s.create_case(CUSTOMER)['id']
    first = s.add_manual_candidate(cid, 'Other Example')
    second = s.add_manual_candidate(cid, 'Different Example')

    def link():
        return next(i['link'] for i in workqueue.build(s)['items'] if i['kind'] == 'hits' and i['case_id'] == cid)

    assert link() == f'match/{cid}?queue=followup'
    s.save_decision(cid, first['id'], 'False Positive', FP)
    assert link() == f"match/{cid}?c={second['id']}"
    s.add_manual_candidate(cid, CUSTOMER['full_name'], {'dob': CUSTOMER['dob']})
    assert link() == f'match/{cid}'


def test_case_owner_target_date_and_my_work(s, monkeypatch):
    monkeypatch.setattr(dbmod, 'CURRENT_ACTOR', dbmod.CURRENT_ACTOR)
    tok = dbmod.CURRENT_ACTOR.set('anna')
    try:
        a = s.create_case(CUSTOMER, target_days=3)['id']
        c = s.get_case(a)
        assert c['assignee'] == 'anna' and c['target_date']
        s.add_manual_candidate(a, 'John Example Listed', dict(LISTED))
        w = workqueue.build(s, me='anna')
        assert w['items'][0]['kind'] == 'hits' and w['items'][0]['status'] == 'not_started' and w['items'][0]['link'] == f"match/{a}?c={s.list_candidates(a)[0]['id']}"
        s.set_case_work(a, target_date='2000-01-01')
        w = workqueue.build(s, me='anna')
        assert w['items'][0]['status'] == 'risk' and w['items'][0]['overdue']
        s.set_case_work(a, assignee='ben')
        assert not [i for i in workqueue.build(s, me='anna')['items'] if i.get('case_id') == a]
        assert [t['name'] for t in workqueue.build(s, me='anna')['team']] == ['ben']
        s.set_case_work(a, assignee=None)
        assert workqueue.build(s, me='anna')['items'][0]['unassigned']
        with pytest.raises(Invalid):
            s.set_case_work(a, assignee='x')
    finally:
        dbmod.CURRENT_ACTOR.reset(tok)


CSV = ('Account ID;Full name;Date of birth;Nationality;Occupation;Passport number;Risk rating\n'
       'ACC-0001;John Michael Example;1970-02-20;British;Teacher;P1234567;Low\n'
       ';No Account;1980-01-01;;;;\n'
       'ACC-0002;;;;;;\n').encode()


def test_customer_register_import_lookup_and_privacy(s):
    r = s.register.import_file('customers.csv', CSV)
    assert (r['added'], r['updated'], r['rejected']) == (1, 0, 2)
    assert r['rejection_reasons'] == {'missing account number': 1, 'missing name': 1}
    hit = s.register.lookup('acc 0001')                 # spaces, dashes and case ignored
    p = hit['profile']
    assert hit['found'] and p['full_name'] == 'John Michael Example' and p['dob'] == '1970-02-20' and p['customer_ref'] == 'ACC-0001'
    assert p['id_numbers'] == [{'type': 'National ID', 'number': 'P1234567'}] and hit['risk_level'] == 'Low'
    assert s.register.lookup('ACC-9999') == {'found': False}
    assert s.register.import_file('again.csv', CSV)['updated'] == 1
    raw = b' '.join(bytes(str(v), 'utf-8') for row in s.db.query('SELECT account_key, batch FROM customer_register') for v in row)
    assert b'ACC-0001' not in raw and b'Example' not in raw
    audit = ' '.join(r['detail'] for r in s.audit_log())
    assert 'ACC-0001' not in audit and 'Example' not in audit
    with pytest.raises(Exception):
        s.register.import_file('x.csv', b'Name\nJohn\n')            # no account column
    assert s.register.clear()['count'] == 0


def test_register_excel_import(s):
    from openpyxl import Workbook
    wb = Workbook(); ws = wb.active
    ws.append(['Customer ID', 'First name', 'Last name', 'DOB', 'Customer type'])
    ws.append(['C-77', 'Jane', 'Sample', '1985-05-05', 'Individual'])
    ws.append(['C-78', 'Example Holdings', '', '2001-01-01', 'Company'])
    buf = io.BytesIO(); wb.save(buf)
    assert s.register.import_file('k.xlsx', buf.getvalue())['added'] == 2
    assert s.register.lookup('C77')['profile']['full_name'] == 'Jane Sample'
    corp = s.register.lookup('C-78')['profile']
    assert corp['subject_type'] == 'corporate' and corp['incorporation_date'] == '2001-01-01'


def test_api_flow(tmp_path):
    app = create_app(tmp_path, token='T', fetch_logo=False)
    c = TestClient(app, headers={'X-AML-Token': 'T'})
    assert c.post('/api/register/import', files={'file': ('c.csv', CSV, 'text/csv')}).json()['added'] == 1
    assert c.get('/api/register/lookup', params={'account': 'ACC-0001'}).json()['found']
    cid = c.post('/api/cases', json=dict(profile=CUSTOMER, risk_level='Medium')).json()['id']
    case = c.get(f'/api/cases/{cid}').json()
    assert case['risk_level'] == 'Medium' and case['assignee']
    assert c.patch(f'/api/cases/{cid}/work', json=dict(target_date='2030-01-01')).json()['target_date'] == '2030-01-01'
    assert c.put(f'/api/cases/{cid}/risk', json=dict(risk_level='High', reason='Adverse media about the employer.')).json()['risk_level'] == 'High'
    w = c.get('/api/work').json()
    assert w['items'] and w['items'][0]['case_id'] == cid
    assert c.get('/api/team').json()
    fe = c.put('/api/four-eyes', json=dict(enabled=False, decisions=[], risk_based=True, sample_rate=20)).json()
    assert fe['risk_based'] and fe['sample_rate'] == 20
