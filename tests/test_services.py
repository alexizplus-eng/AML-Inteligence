"""Case management integrity: isolation, append-only decisions, drafts, edits, encryption, audit."""
import sqlite3

import pytest

from aml_intel.services import Invalid, NotFound
from helpers import PERSON, make_pdf, services

REPORT = [['2 matches found', 'Match 1: John Michael Example', 'Date of birth: 1970-02-20', 'Nationality: British',
           'Match 2: Jon Example', 'Date of birth: 1966-01-01']]


@pytest.fixture
def svc(tmp_path):
    return services(tmp_path)


PDF = make_pdf(REPORT)


@pytest.fixture
def case(svc):
    cid = svc.create_case(PERSON)['id']
    svc.add_document(cid, 'r.pdf', PDF)
    return cid


def test_import_creates_candidates_with_assessment(svc, case):
    ks = svc.list_candidates(case)
    assert [k['name'] for k in ks] == ['John Michael Example', 'Jon Example']
    assert ks[0]['assessment']['preliminary']['key'] == 'strong'
    assert ks[1]['assessment']['preliminary']['key'] == 'conflicting'


def test_duplicate_file_rejected(svc, case):
    with pytest.raises(Invalid):
        svc.add_document(case, 'again.pdf', PDF)


def test_cross_case_isolation(svc, case):
    other = svc.create_case(dict(full_name='Someone Else'))['id']
    k = svc.list_candidates(case)[0]
    with pytest.raises(NotFound):
        svc.save_decision(other, k['id'], 'False Positive', 'x' * 30)
    with pytest.raises(NotFound):
        svc.get_candidate(other, k['id'])
    with pytest.raises(NotFound):
        svc.add_finding(other, dict(title='t', url='https://example.com'), candidate_id=k['id'])
    did = svc.list_documents(case)[0]['id']
    with pytest.raises(NotFound):
        svc.document_bytes(other, did)


def test_decisions_are_append_only_and_need_rationale(svc, case):
    k = svc.list_candidates(case)[0]
    with pytest.raises(Invalid):
        svc.save_decision(case, k['id'], 'Positive Match', 'too short')
    svc.save_decision(case, k['id'], 'Possible Match', 'DOB agrees; awaiting passport copy for confirmation.')
    svc.save_decision(case, k['id'], 'Positive Match', 'Passport copy received; DOB and nationality confirmed.', ['Fictional passport review'])
    hist = svc.get_candidate(case, k['id'])['decision_history']
    assert [h['decision'] for h in hist] == ['Possible Match', 'Positive Match']
    assert hist[1]['supersedes_id'] == hist[0]['id']
    assert svc.list_candidates(case)[1]['decision'] is None  # not attached to the wrong candidate


def test_drafts_persist_and_clear_on_save(svc, case):
    k = svc.list_candidates(case)[0]
    svc.save_draft(case, k['id'], dict(decision='False Positive', rationale='working note', references=['p.1']))
    assert svc.get_candidate(case, k['id'])['draft']['rationale'] == 'working note'
    svc.save_decision(case, k['id'], 'False Positive', 'Different DOB on passport; excluded by analyst review.')
    assert svc.get_candidate(case, k['id'])['draft'] is None


def test_attribute_correction_preserves_original(svc, case):
    k = svc.list_candidates(case)[1]
    k2 = svc.edit_attribute(case, k['id'], 'dob', 0, '1970-02-20', 'OCR misread')
    item = k2['attributes']['dob'][0]
    assert item['original_value'] == '1966-01-01' and item['source'] == 'analyst-corrected'
    assert k2['assessment']['preliminary']['key'] != 'conflicting'
    assert k2['history'][-1]['reason'] == 'OCR misread'


def test_split_and_merge_preserve_originals(svc, case):
    ks = svc.list_candidates(case)
    merged = svc.merge_candidates(case, [ks[0]['id'], ks[1]['id']])[0]
    assert set(merged['parent_ids']) == {ks[0]['id'], ks[1]['id']}
    all_ = svc.list_candidates(case, include_superseded=True)
    assert {x['state'] for x in all_ if x['id'] in (ks[0]['id'], ks[1]['id'])} == {'superseded'}
    parts = svc.split_candidate(case, merged['id'], 4)
    assert len(parts) == 2 and all(p['parent_ids'] == [merged['id']] for p in parts)


def test_duplicate_customer_detected(svc, case):
    r = svc.create_case(dict(full_name='john  michael EXAMPLE', dob='1970-02-20'))
    assert r.get('duplicates')
    assert 'id' in svc.create_case(dict(full_name='John Michael Example', dob='1970-02-20'), allow_duplicate=True)


def test_profile_validation(svc):
    with pytest.raises(Invalid):
        svc.create_case(dict(full_name=''))
    with pytest.raises(Invalid):
        svc.create_case(dict(full_name='A Person', dob='31/31/31'))
    with pytest.raises(Invalid):
        svc.create_case(dict(subject_type='corporate', full_name='X Ltd', lei='SHORT'))


def test_encryption_at_rest(svc, case, tmp_path):
    raw = (tmp_path / 'aml_intelligence.sqlite3').read_bytes()
    for wal in tmp_path.glob('*.sqlite3-wal'):
        raw += wal.read_bytes()
    assert b'John Michael Example' not in raw and b'1970-02-20' not in raw
    stored = list((tmp_path / 'documents').iterdir())[0].read_bytes()
    assert not stored.startswith(b'%PDF')


def test_audit_chain_detects_tampering(svc, case, tmp_path):
    assert svc.db.verify_audit()['ok']
    con = sqlite3.connect(tmp_path / 'aml_intelligence.sqlite3')
    con.execute("UPDATE audit SET action='decision.saved' WHERE id=1")
    con.commit()
    con.close()
    assert not svc.db.verify_audit()['ok']


def test_audit_contains_no_personal_data(svc, case):
    import json
    blob = json.dumps(svc.audit_log())
    assert 'John Michael Example' not in blob and '1970-02-20' not in blob


def test_findings_dedupe_and_verification_rules(svc, case):
    k = svc.list_candidates(case)[0]
    f1 = svc.add_finding(case, dict(title='A', url='https://www.example.com/a/', source='S1', source_type='News search'), candidate_id=k['id'])
    f2 = svc.add_finding(case, dict(title='A dup', url='https://example.com/a', source='S2', source_type='News search'), candidate_id=k['id'])
    assert f1 == f2
    f = svc.list_findings(case)[0]
    assert f['verification'] == 'Search snippet only' and len(f['provenance']) == 2
    nourl = svc.add_finding(case, dict(title='Claim without URL'))
    with pytest.raises(Invalid):
        svc.update_finding(case, nourl, verification='Verified original source')
    with pytest.raises(Invalid):
        svc.add_finding(case, dict(title='bad', url='javascript:alert(1)'))


def test_profile_update_reassesses_but_keeps_decisions(svc, case):
    k = svc.list_candidates(case)[1]
    svc.save_decision(case, k['id'], 'False Positive', 'DOB 1966 vs 1970 on passport; different person.')
    svc.update_profile(case, dict(PERSON, dob='1966-01-01'))
    k2 = svc.get_candidate(case, k['id'])
    assert k2['decision_history'][-2]['decision'] == 'False Positive'
    assert k2['decision']['decision'] == 'Pending Review'
    assert not k2['review']['complete']
    assert k2['assessment']['attributes'][2]['status_key'] == 'exact'


def test_dashboard_counts(svc, case):
    k = svc.list_candidates(case)[0]
    svc.save_decision(case, k['id'], 'Positive Match', 'Confirmed with passport and proof of address documents.', ['Fictional passport review'])
    d = svc.dashboard()
    assert len(d['confirmed']) == 1 and len(d['pending_reviews']) == 1


def test_delete_case_removes_documents(svc, case, tmp_path):
    svc.delete_case(case)
    assert not list((tmp_path / 'documents').iterdir())
    assert svc.db.verify_audit()['ok']
