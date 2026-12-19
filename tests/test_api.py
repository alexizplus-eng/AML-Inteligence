"""API-level tests: security guard, demo workflow, research with simulated failures, reports, AI and bulk."""
import json
import time
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from aml_intel.api.app import create_app
from aml_intel.research import open_web
from helpers import make_pdf

H = {'X-AML-Token': 'TOKEN'}


@pytest.fixture
def client(tmp_path):
    app = create_app(tmp_path, token='TOKEN', allowed_hosts={'testserver', '127.0.0.1', 'localhost'}, fetch_logo=False)
    return TestClient(app)


@pytest.fixture
def offline_client(client):
    # A fresh workspace has no cached lists. Never wait for live providers in these tests.
    assert client.put('/api/settings', headers=H, json=dict(offline_mode=True)).status_code == 200
    return client


def wait(client, job):
    for _ in range(300):
        j = client.get(f'/api/jobs/{job["id"]}', headers=H).json()
        if j['status'] not in ('queued', 'running'):
            return j
        time.sleep(0.05)
    raise AssertionError('job did not finish')


def test_token_and_host_guard(client, tmp_path):
    assert client.get('/api/meta').status_code == 401
    assert client.get('/api/meta', headers={'X-AML-Token': 'wrong'}).status_code == 401
    assert client.get('/api/meta', headers=H).status_code == 200
    assert client.get('/api/meta', headers={**H, 'host': 'evil.example'}).status_code == 403
    r = client.get('/', headers=H)
    assert r.headers['content-security-policy'].startswith("default-src 'self'")
    assert r.headers['x-content-type-options'] == 'nosniff'


def test_demo_workflow_end_to_end(offline_client):
    client = offline_client
    cid = client.post('/api/demo/load', headers=H).json()['case_id']
    case = client.get(f'/api/cases/{cid}', headers=H).json()
    assert case['is_demo'] and len(case['candidates']) == 4
    prelim = [k['assessment']['preliminary']['key'] for k in case['candidates']]
    assert prelim == ['strong', 'possible', 'conflicting', 'insufficient']
    assert case['documents'][0]['injection'], 'demo report injection line must be flagged'
    assert sum(f['is_simulated'] for f in case['findings']) == 3
    k = case['candidates'][0]
    assert client.post(f'/api/cases/{cid}/candidates/{k["id"]}/decisions', headers=H, json=dict(decision='Positive Match', rationale='short')).status_code == 400
    r = client.post(f'/api/cases/{cid}/candidates/{k["id"]}/decisions', headers=H, json=dict(decision='Possible Match', rationale='Passport number agrees; DOB format ambiguous — request certified copy.'))
    assert r.status_code == 200 and r.json()['decision']['decision'] == 'Possible Match'
    j = wait(client, client.post(f'/api/cases/{cid}/sanctions', headers=H, json={}).json())
    assert j['status'] == 'completed'
    run = client.get(f'/api/cases/{cid}', headers=H).json()['runs'][0]
    assert any(h['simulated'] for h in run['results']), 'simulated demo list should produce a labelled hit'
    assert not run['complete']  # official lists unreachable in the test environment => incomplete, never clear
    hit = next(h for h in run['results'] if h['simulated'])
    promoted = client.post(f'/api/cases/{cid}/sanctions/{run["id"]}/promote', headers=H, json=dict(source=hit['source'], uid=hit['uid'])).json()
    assert promoted['origin'] == 'manual' and promoted['attributes']['dob']
    for fmt in ('pdf', 'docx', 'xlsx', 'html', 'json'):
        rr = client.get(f'/api/cases/{cid}/report?format={fmt}', headers=H)
        assert rr.status_code == 200 and len(rr.content) > 1000, fmt
    model = json.loads(client.get(f'/api/cases/{cid}/report?format=json', headers=H).content)
    assert model['demo'] and model['candidates'][0]['decision']['decision'].startswith('Possible Match')
    assert any(f['simulated'] for f in model['candidates'][0]['findings'])
    assert client.get('/api/audit/verify', headers=H).json()['ok']


def test_page_render_and_highlight(client):
    cid = client.post('/api/demo/load', headers=H).json()['case_id']
    did = client.get(f'/api/cases/{cid}', headers=H).json()['documents'][0]['id']
    png = client.get(f'/api/cases/{cid}/documents/{did}/pages/1.png', headers=H)
    assert png.status_code == 200 and png.content[:4] == b'\x89PNG'
    assert client.get(f'/api/cases/{cid}/documents/{did}/pages/1/highlight', params={'text': 'Match score: 97'}, headers=H).json()
    assert client.get(f'/api/cases/{cid}/documents/{did}/file?t=TOKEN').content.startswith(b'%PDF')


def test_research_requires_consent_and_preserves_partial_results(client):
    cid = client.post('/api/cases', headers=H, json=dict(profile=dict(full_name='Alpha Demo'))).json()['id']
    client.post(f'/api/cases/{cid}/candidates', headers=H, json=dict(name='Alpha Demo'))
    kid = client.get(f'/api/cases/{cid}', headers=H).json()['candidates'][0]['id']
    assert client.post(f'/api/cases/{cid}/research', headers=H, json=dict(candidate_ids=[kid])).status_code == 400

    def fake_fetch(base, params):
        if 'wikidata' in base:
            raise ValueError('HTTP 503 — source unavailable')
        if 'gov.uk' in base:
            return {'results': [{'title': 'Alpha Demo fined for fraud', 'link': '/government/news/alpha', 'description': 'Alpha Demo was charged', 'public_timestamp': '2025-01-01'}]}
        return {'results': [], 'articles': [], 'search': [], 'query': {'search': []}, 'data': [], 'items': []}
    with patch.object(open_web, 'get_json', side_effect=fake_fetch), patch('aml_intel.research.open_web.news_feeds.query', return_value=[]):
        job = client.post(f'/api/cases/{cid}/research', headers=H, json=dict(candidate_ids=[kid], consent=True,
                                                                                sources=['GOV.UK Search', 'Wikidata', 'US Federal Register'])).json()
        j = wait(client, job)
    assert j['status'] == 'completed'
    case = client.get(f'/api/cases/{cid}', headers=H).json()
    f = case['findings'][0]
    assert f['title'] == 'Alpha Demo fined for fraud' and f['verification'] == 'Search snippet only'
    assert 'Fraud' in f['topic'] and f['legal_stage'] == 'Charged / indicted'
    run = next(r for r in case['runs'] if r['kind'] == 'research')
    assert run['statuses']['Wikidata']['status'] == 'Unavailable'
    assert run['statuses']['GOV.UK Search']['status'].startswith('Completed')
    assert run['errors'] and run['errors'][0]['source'] == 'Wikidata'
    audit = client.get(f'/api/audit?case_id={cid}', headers=H).json()
    assert any(a['action'] == 'research.consent' and 'candidate names only' in a['detail'] for a in audit)


def test_offline_mode_blocks_research(offline_client):
    client = offline_client
    cid = client.post('/api/cases', headers=H, json=dict(profile=dict(full_name='Beta Demo'))).json()['id']
    kid = client.post(f'/api/cases/{cid}/candidates', headers=H, json=dict(name='Beta Demo')).json()['id']
    r = client.post(f'/api/cases/{cid}/research', headers=H, json=dict(candidate_ids=[kid], consent=True))
    assert r.status_code == 400 and 'Offline' in r.json()['detail']


def test_ai_disabled_by_default(client):
    cid = client.post('/api/demo/load', headers=H).json()['case_id']
    kid = client.get(f'/api/cases/{cid}', headers=H).json()['candidates'][0]['id']
    r = client.post(f'/api/cases/{cid}/candidates/{kid}/ai-review', headers=H)
    assert r.status_code == 409
    ai = client.get('/api/ai', headers=H).json()
    assert not ai['enabled'] and not ai['live_tested']
    assert 'Deterministic draft' in client.get(f'/api/cases/{cid}/candidates/{kid}/draft-comment', headers=H).json()['label']


def test_secrets_encrypted_and_not_exported(client, tmp_path):
    client.put('/api/settings/secret/openai', headers=H, json=dict(value='sk-test-SECRET-123'))
    assert client.get('/api/ai', headers=H).json()['has_key']
    raw = (tmp_path / 'aml_intelligence.sqlite3').read_bytes() + b''.join(p.read_bytes() for p in tmp_path.glob('*-wal'))
    assert b'sk-test-SECRET-123' not in raw
    diag = client.get('/api/diagnostics/export', headers=H).content
    assert b'sk-test' not in diag and str(tmp_path).encode() not in diag


def test_report_escapes_malicious_content(client):
    cid = client.post('/api/cases', headers=H, json=dict(profile=dict(full_name='Gamma <script>alert(1)</script>'))).json()['id']
    client.post(f'/api/cases/{cid}/candidates', headers=H, json=dict(name='<img src=x onerror=alert(1)>'))
    html = client.get(f'/api/cases/{cid}/report?format=html', headers=H).text
    assert '<script>alert(1)</script>' not in html and '<img src=x' not in html


def test_upload_rejects_non_pdf_and_reports_extraction_job(client):
    cid = client.post('/api/cases', headers=H, json=dict(profile=dict(full_name='Delta Demo'))).json()['id']
    bad = client.post(f'/api/cases/{cid}/documents', headers=H, files={'files': ('x.pdf', b'MZ not a pdf', 'application/pdf')})
    assert bad.status_code == 400
    pdf = make_pdf([['3 matches found', 'Match 1: Delta Demo', 'Match 2: Delta Demos']])
    j = wait(client, client.post(f'/api/cases/{cid}/documents', headers=H, files={'files': ('r.pdf', pdf, 'application/pdf')}, data={'ocr_enabled': 'false'}).json())
    assert j['status'] == 'completed' and j['result'][0]['candidates'] == 2
    doc = client.get(f'/api/cases/{cid}', headers=H).json()['documents'][0]
    assert any('states 3' in w for w in doc['warnings'])


def test_delete_requires_typed_reference(client):
    r = client.post('/api/cases', headers=H, json=dict(profile=dict(full_name='Epsilon Demo'))).json()
    assert client.delete(f'/api/cases/{r["id"]}?confirm=wrong', headers=H).status_code == 400
    assert client.delete(f'/api/cases/{r["id"]}?confirm={r["ref"]}', headers=H).status_code == 200


def test_bulk_endpoint_validation(offline_client):
    client = offline_client
    assert client.post('/api/bulk', headers=H, files={'file': ('x.txt', b'nothing', 'text/plain')}).status_code == 400
    r = client.post('/api/bulk', headers=H, files={'file': ('x.csv', b'name,type\nZeta Demo,Individual\n', 'text/csv')}).json()
    j = wait(client, r)
    assert j['status'] == 'completed' and j['result']['results'][0]['status'] == 'Incomplete coverage'
    assert set(j['result']['results'][0]['sources'].values()) == {'Unavailable'}
    assert client.get(f'/api/bulk/{r["id"]}/export?format=csv', headers=H).status_code == 200
