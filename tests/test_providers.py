"""Provider readers (Bridger Insight XG, World-Check, WorldCompliance) on fictional replicas of the real layouts."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import provider_samples as ps  # noqa: E402

from aml_intel.identity import names  # noqa: E402
from aml_intel.ingestion import parser, reader  # noqa: E402
from helpers import services  # noqa: E402

P = ps.PERSON
BR, WC, WCO = ps.bridger(), ps.worldcheck(), ps.worldcompliance()


def parse(data):
    return parser.parse(reader.extract_pages(data))


def values(c, key):
    return [x['value'] for x in c['attributes'].get(key, [])]


def test_bridger_customer_and_candidate():
    r = parse(BR)
    assert r['provider_hint'].startswith('Bridger') and r['declared_counts'] == [1]
    cu = r['customer']
    assert cu['full_name']['value'] == P['name'] and cu['dob']['value'] == P['dob_dmy'] and cu['customer_ref']['value'] == P['account']
    assert cu['id_numbers'][0]['number'] == P['nric'] and cu['residence_country']['value'] == 'Singapore'
    (c,) = r['candidates']
    assert c['name'] == P['listed'] and c['provider_score'] == '100'
    assert '1991' in values(c, 'dob') and '1992/00/00' in values(c, 'dob')
    assert all('DOB' not in v and 'date' in v.lower() or 'updated' in v.lower() for v in values(c, 'source_dates'))  # record dates never DOB
    assert values(c, 'reference_id') == [P['entity']] and values(c, 'gender') == ['Male'] and values(c, 'entity_type') == ['Individual']
    assert any('Fraud' in v for v in values(c, 'risk_category')) and values(c, 'urls')


def test_worldcheck_columns_kept_apart():
    r = parse(WC)
    cu = r['customer']
    assert cu['full_name']['value'] == P['name'] and cu['dob']['value'] == P['dob_text']
    assert cu['id_numbers'][0] == {**cu['id_numbers'][0], 'number': P['nric'], 'type': 'SG-NRIC', 'country': 'SGP'}
    (c,) = r['candidates']
    assert c['name'] == P['listed'] and values(c, 'reference_id') == [P['wc_uid']]
    assert P['dob_text'] not in ' '.join(values(c, 'dob'))      # the client's DOB never leaks into the list record
    assert '1992' in values(c, 'dob') and values(c, 'occupation') == ['Courier']
    assert any('field comparison' in v and '×' in v for v in values(c, 'notes'))


def test_worldcompliance_profile():
    r = parse(WCO)
    assert r['customer'] == {} and any('does not include your customer' in w for w in r['warnings'])
    (c,) = r['candidates']
    assert c['name'] == P['listed'] and values(c, 'dob') == ['1992', '1991'] and values(c, 'reference_id') == [P['entity']]
    assert values(c, 'reason_listed') and not values(c, 'occupation')    # "Position: Convicted of…" is not an occupation


def test_blank_submitted_cell_and_missing_key_data():
    pages = [dict(page=1, text='World-Check One Match Details Report\nWORLD-CHECK UID: A1\n'
                  'Date of Birth 14 Jun 1991 1992', tables=[dict(headers=['Client/Submitted Data','World-Check Data'],
                  rows=[dict(label='Date of Birth',left='',right='1992')])])]
    r = parser.parse(pages)
    assert values(r['candidates'][0], 'dob') == ['1992']
    assert not r['customer'] and any('KEY DATA' in w for w in r['warnings'])


@pytest.mark.parametrize('fixture,uid', [(WC, P['wc_uid']), (WCO, P['entity'])])
def test_joined_profiles_keep_their_own_pages(fixture, uid):
    a = reader.extract_pages(fixture)
    b = [dict(page=p['page'] + len(a), text=p['text'].replace(str(uid), 'OTHER123'), tables=p['tables']) for p in a]
    r = parser.parse(a+b)
    first, second = r['candidates']
    assert values(first, 'reference_id') == [str(uid)]
    assert values(second, 'reference_id') == ['OTHER123']
    assert max(first['pages']) < min(second['pages'])
    assert any('Multiple provider profiles' in w for w in r['warnings'])


def test_two_profile_ids_on_same_page_require_manual_check():
    r = parser.parse([dict(page=1,text='WORLD-CHECK RECORD UID: A\nKEY DATA\nName Person A\nWORLD-CHECK RECORD UID: B')])
    assert not r['candidates'] and any('Multiple profile IDs' in w for w in r['warnings'])


def test_name_connector_bin():
    assert names.compare_pair(P['name'], P['listed'])['key'] == 'exact'


def test_preview_case_links_and_wrong_case(tmp_path):
    s = services(tmp_path)
    files = [('br.pdf', BR), ('wc.pdf', WC), ('wco.pdf', WCO)]
    pv = s.preview_reports(files)
    prof = pv['profile']
    assert prof['full_name'] == P['name'] and prof['dob'] == P['dob_text'] and prof['customer_ref'] == P['account'] and not pv['conflicts']
    cid = s.create_case(prof)['id']
    for n, d in files:
        s.add_document(cid, n, d, ocr_enabled=False)
    ks = s.list_candidates(cid)
    assert len(ks) == 3
    assert {l['reason'] for k in ks for l in k['links']} >= {f"same provider record ID {P['entity']}", 'same name and birth year'}
    assert all(k['assessment']['preliminary']['key'] == 'possible' for k in ks)
    steps = ' '.join(ks[1]['assessment']['verification_steps'])
    assert 'Courier' in steps and 'partial date of birth' in steps
    doc = s.list_documents(cid)[0]
    assert {c['field']: c['level'] for c in doc['consistency']}.get('Name') == 'ok'
    other = s.create_case(dict(full_name='Someone Unrelated', dob='1970-01-01'))['id']
    w = s.add_document(other, 'br.pdf', BR, ocr_enabled=False)['warnings']
    assert any('belongs to this case' in x for x in w) and any('date of birth' in x for x in w)


def test_apply_customer_fills_only_missing(tmp_path):
    s = services(tmp_path)
    cid = s.create_case(dict(full_name=P['name'], nationalities='Malaysia'))['id']
    did = s.add_document(cid, 'wc.pdf', WC, ocr_enabled=False)['id']
    added = s.apply_report_customer(cid, did)
    prof = s.get_case(cid)['profile']
    assert 'dob' in added and prof['dob'] == P['dob_text'] and prof['nationalities'] == 'Malaysia'   # never overwrites


def test_apply_decision_to_linked(tmp_path):
    from fastapi.testclient import TestClient
    from aml_intel.api.app import create_app
    H = {'X-AML-Token': 'T'}
    c = TestClient(create_app(tmp_path, token='T', allowed_hosts={'testserver'}, fetch_logo=False))
    pv = c.post('/api/reports/preview', headers=H, files=[('files', ('br.pdf', BR, 'application/pdf')), ('files', ('wc.pdf', WC, 'application/pdf'))]).json()
    assert pv['profile']['full_name'] == P['name']
    cid = c.post('/api/cases', headers=H, json=dict(profile=pv['profile'])).json()['id']
    s = c.app.state.svc
    s.add_document(cid, 'br.pdf', BR, ocr_enabled=False)
    s.add_document(cid, 'wc.pdf', WC, ocr_enabled=False)
    k1, k2 = s.list_candidates(cid)
    r = c.post(f'/api/cases/{cid}/candidates/{k1["id"]}/decisions', headers=H,
               json=dict(decision='False Positive', rationale='Customer is an engineer; listed person is a courier with different full DOB.', apply_to_linked=True)).json()
    assert r['decision']['decision'] == 'False Positive'
    k2b = s.get_candidate(cid, k2['id'])
    assert k2b['decision']['decision'] == 'False Positive' and k2b['decision']['rationale'].startswith(f"Same listed subject as candidate #{k1['seq']}")


# ------------------------------------------------------------------ provider result check
from aml_intel.identity import engine, provider_check as pcm  # noqa: E402
from datetime import date  # noqa: E402

PROFILE = dict(full_name=P['name'], dob=P['dob_text'], gender='Male', nationalities='Singapore', residence_country='Singapore')


def _check(data):
    (c,) = parse(data)['candidates']
    return engine.assess(PROFILE, c)['provider_check']


def by(items, field, verdict=None):
    return [i for i in items if i['field'] == field and (verdict is None or i['verdict'] == verdict)]


def test_world_check_tick_on_matching_year_is_overstated():
    import provider_samples as ps2
    data = ps2.worldcheck(dict(P, dob_text='14 Jun 1992'))
    (c,) = parse(data)['candidates']
    pc = engine.assess(dict(PROFILE, dob='14 Jun 1992'), c)['provider_check']
    assert by(pc['items'], 'Date of Birth')[0]['verdict'] == 'overstated'


def test_world_check_tick_on_different_year_is_incorrect():
    pc = _check(WC)
    dob = by(pc['items'], 'Date of Birth')[0]
    assert dob['verdict'] == 'incorrect' and '1991' in dob['finding'] and 'inferred' in dob['finding']
    assert by(pc['items'], 'Name')[0]['verdict'] == 'confirmed'
    assert by(pc['items'], 'Identification Number(s)')[0]['verdict'] == 'clarified'
    age = by(pc['items'], 'Age')[0]
    assert age['verdict'] == 'conflict' and '22 Nov 1991 and 21 Nov 1992' in age['finding'] and 'was 35' in age['finding']
    assert pc['needs_review'] and 'contradicted' in pc['headline']


def test_bridger_score_100_is_overstated_and_summary_incomplete():
    pc = _check(BR)
    assert by(pc['items'], 'Score')[0]['verdict'] == 'overstated'
    assert by(pc['items'], 'Date of birth', 'overstated') and by(pc['items'], 'Date of birth', 'incomplete')
    assert '1992' in by(pc['items'], 'Date of birth', 'incomplete')[0]['finding']


def test_world_compliance_makes_no_customer_claim():
    pc = _check(WCO)
    assert [i['verdict'] for i in pc['items']] == ['clarified'] and not pc['needs_review']


def test_birth_window_and_age():
    assert pcm.birth_window(25, date(2026, 11, 21)) == (date(2000, 11, 22), date(2001, 11, 21))
    assert pcm.age_on(date(2000, 9, 23), date(2026, 11, 21)) == 26
    assert pcm.check_age('X', 26, '21 Nov 2026', '23 Sep 2000')['verdict'] == 'confirmed'
    assert pcm.check_age('X', 25, '21 Nov 2026', '2005')['verdict'] == 'conflict'


def test_ages_in_text():
    t = 'A former courier, Farid Hakim Example Rahman, 33, was sentenced on Monday. Another man, 50, was not.'
    assert [a['age'] for a in pcm.ages_in_text(t, P['listed'])] == [33]
    assert pcm.ages_in_text('Example Rahman (34) appeared in court.', P['listed'])[0]['age'] == 34
    assert pcm.ages_in_text('The 33-year-old Example Rahman pleaded guilty.', P['listed'])[0]['age'] == 33
    assert pcm.ages_in_text('Nothing about age here, Example Rahman said.', P['listed']) == []
    assert pcm.published_date('<meta property="article:published_time" content="2025-05-02T08:00:00Z">') == '2025-05-02'


def test_source_age_check_with_fake_pages(tmp_path):
    s = services(tmp_path)
    cid = s.create_case(PROFILE)['id']
    s.add_document(cid, 'wc.pdf', WC, ocr_enabled=False)
    (k,) = s.list_candidates(cid)
    pages = {'https://www.example.org/fictional-court/courier-cheating-case':
             ('<meta property="article:published_time" content="2025-05-02">', f"{P['listed']}, 33, was convicted of cheating.", 'https://www.example.org/x')}
    r = s.check_source_ages(cid, k['id'], fetch=lambda u: pages[u])
    (e,) = r['results']
    assert e['status'] == 'age found' and e['item']['verdict'] == 'confirmed'      # born 14 Jun 1991 → 33 on 2 May 2025
    items = r['candidate']['assessment']['provider_check']['items']
    assert any(i['provider'] == 'Source article' for i in items)
    pages[next(iter(pages))] = ('<meta property="article:published_time" content="2025-05-02">', f"{P['listed']}, 41, was convicted.", 'https://www.example.org/x')
    e = s.check_source_ages(cid, k['id'], fetch=lambda u: pages[u])['results'][0]
    assert e['item']['verdict'] == 'conflict'
    def boom(u):
        raise OSError('blocked')
    assert s.check_source_ages(cid, k['id'], fetch=boom)['results'][0]['status'] == 'not reachable'


def test_decision_check_flags_unsupported_decisions(tmp_path):
    s = services(tmp_path)
    cid = s.create_case(PROFILE)['id']
    s.add_document(cid, 'wc.pdf', WC, ocr_enabled=False)
    (k,) = s.list_candidates(cid)
    assert any('no strong identifier' in n for n in s.decision_check('Positive Match', k))
    assert any('provider’s own result' in n for n in s.decision_check('Positive Match', k))
    assert any('excludes' in n for n in s.decision_check('False Positive', k))
