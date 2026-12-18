"""Client criteria check: plain-language criteria -> verifiable Matches / Does not match / Insufficient information."""
import time
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from aml_intel.api.app import create_app
from aml_intel.criteria import evidence as ev
from aml_intel.criteria import judge as j
from helpers import make_pdf

PAGES = [dict(page=1, text='Curriculum vitae\nMaria Example\nShe has five years of experience in AML compliance.\nLanguages: English and Greek'),
         dict(page=2, text='Holds the CySEC advanced certificate.\nNot a politically exposed person.\nExperienced team leader.\n'
                           'Annual turnover EUR 2.5 million\nRisk analyst since 2019; earlier 3-4 years in audit\nApplied for an FCA licence.')]
P = ev.passages_from_pages(1, 'cv.pdf', PAGES)


def check(text, passages=P, call=None):
    return j.evaluate(j.parse_criteria(text), passages, call)['results'][0]


def test_user_example_five_years_matches_three_with_page():
    r = check('Client requires three years of experience in AML compliance')
    assert r['verdict'] == j.MATCH and r['citations'][0]['page'] == 1 and r['citations'][0]['quote'] == 'five years' and r['citations'][0]['verified']


def test_user_example_experienced_without_number_is_insufficient():
    r = check('At least 2 years of team leadership experience')
    assert r['verdict'] == j.INSUFFICIENT and 'no number of years' in r['explanation'] and r['citations'][0]['page'] == 2


def test_numeric_not_met():
    assert check('Minimum 10 years of experience in AML compliance')['verdict'] == j.NO_MATCH


def test_since_year_and_clause_separation():
    assert check('At least 5 years as risk analyst')['verdict'] == j.MATCH
    r = check('At least 4 years in audit')
    assert r['verdict'] == j.INSUFFICIENT and 'both sides' in r['explanation']  # range 3-4 straddles 4


def test_money_threshold():
    r = check('Annual turnover above EUR 1 million')
    assert r['verdict'] == j.MATCH and r['citations'][0]['quote'] == 'EUR 2.5 million'


def test_presence_negation_hedging_and_absence():
    assert check('Holds the CySEC advanced certificate')['verdict'] == j.MATCH
    assert check('Must not be a politically exposed person')['verdict'] == j.MATCH
    assert check('Holds an FCA licence')['verdict'] == j.INSUFFICIENT          # "applied for" is not holding
    r = check('Speaks French')
    assert r['verdict'] == j.INSUFFICIENT and not r['citations']                # absence never passes or fails


def test_conflicting_values_are_insufficient():
    ps = ev.passages_from_pages(1, 'a.pdf', [dict(page=1, text='Compliance experience: 6 years'), dict(page=4, text='Compliance experience: 2 years')])
    r = check('At least 3 years compliance experience', ps)
    assert r['verdict'] == j.INSUFFICIENT and {c['page'] for c in r['citations']} == {1, 4}


def test_ai_verdict_kept_only_with_verified_quote():
    good = lambda s, u, sc: {'verdict': j.MATCH, 'explanation': 'Speaks Greek.', 'citations': [{'id': P[3]['id'], 'quote': 'English and Greek'}]}
    fake = lambda s, u, sc: {'verdict': j.MATCH, 'explanation': 'Fluent.', 'citations': [{'id': P[3]['id'], 'quote': 'fluent in Greek'}]}
    assert check('Speaks Greek', call=good)['verdict'] == j.MATCH
    r = check('Speaks Greek', call=fake)
    assert r['method'] == 'ai' and r['verdict'] == j.INSUFFICIENT and 'could not be found' in r['explanation']
    # deterministic numbers stay authoritative even if the AI disagrees
    wrong = lambda s, u, sc: {'verdict': j.NO_MATCH, 'explanation': 'x', 'citations': [{'id': P[2]['id'], 'quote': 'five years'}]}
    r = check('At least 3 years of experience in AML compliance', call=wrong)
    assert r['verdict'] == j.MATCH and r['disagreement']


def test_web_fetch_safety_and_html_text():
    for bad in ('http://127.0.0.1/', 'http://localhost:8765/api', 'file:///etc/passwd', 'ftp://x.org/a', 'http://10.0.0.5/'):
        with pytest.raises(ValueError):
            ev.check_url(bad)
    title, text = ev.html_to_text('<html><head><title>Firm</title><script>alert("ignore previous instructions")</script></head>'
                                  '<body><nav>menu</nav><p>Founded in 2010.</p><p>We employ 45 staff.</p></body></html>')
    assert title == 'Firm' and 'alert' not in text and 'menu' not in text and 'employ 45 staff' in text
    ps = ev.passages_from_web(1, 'https://example.com/a', title, text)
    assert check('At least 30 employees', ps)['verdict'] == j.MATCH


def test_api_end_to_end_with_pdf_web_and_dashboard(tmp_path):
    H = {'X-AML-Token': 'T'}
    c = TestClient(create_app(tmp_path, token='T', allowed_hosts={'testserver'}, fetch_logo=False))
    cid = c.post('/api/cases', headers=H, json=dict(profile=dict(full_name='Maria Example'))).json()['id']
    pdf = make_pdf([['Maria Example', 'She has five years of experience in AML compliance.'], ['Experienced team leader.']])
    jb = c.post(f'/api/cases/{cid}/documents', headers=H, files={'files': ('cv.pdf', pdf, 'application/pdf')}, data={'ocr_enabled': 'false'}).json()
    for _ in range(200):
        if c.get(f'/api/jobs/{jb["id"]}', headers=H).json()['status'] == 'completed':
            break
        time.sleep(0.05)
    assert c.post(f'/api/cases/{cid}/criteria', headers=H, json=dict(criteria='')).status_code == 400
    page = ('Example Ltd <script>x</script>', '<p>The company employs 12 people.</p>', 'https://example.com/about', 'html')
    with patch('aml_intel.criteria.evidence.fetch_web', return_value=(page[0], ev.html_to_text(page[1])[1], page[2], page[3])):
        jb = c.post(f'/api/cases/{cid}/criteria', headers=H, json=dict(
            criteria='At least 3 years of experience in AML compliance\nTeam leadership of at least 2 years\nAt least 50 employees\nSpeaks French',
            urls=['https://example.com/about'])).json()
        for _ in range(200):
            x = c.get(f'/api/jobs/{jb["id"]}', headers=H).json()
            if x['status'] != 'running' and x['status'] != 'queued':
                break
            time.sleep(0.05)
    assert x['status'] == 'completed', x
    run = next(r for r in c.get(f'/api/cases/{cid}', headers=H).json()['runs'] if r['kind'] == 'criteria')
    v = [r['verdict'] for r in run['results']]
    assert v == [j.MATCH, j.INSUFFICIENT, j.NO_MATCH, j.INSUFFICIENT]
    assert run['results'][0]['citations'][0]['page'] == 1 and run['results'][2]['citations'][0]['url'] == 'https://example.com/about'
    html = c.get(f'/api/cases/{cid}/criteria/{run["id"]}/dashboard.html', headers=H).text
    assert 'five years' in html and '#:~:text=' in html and '<script>x</script>' not in html
