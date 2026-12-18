"""1.1 features: supervisor four-eyes, schema migration, OpenSanctions, OpenAI connection test, logo, self-test, quit."""
import io
import sqlite3
import time
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from aml_intel import branding, scheduler
from aml_intel.ai import orchestrator as ai
from aml_intel.api.app import create_app
from aml_intel.identity import names
from aml_intel.research import opensanctions
from aml_intel.services import Invalid
from aml_intel.storage import db as dbmod
from helpers import PERSON, services

H = {'X-AML-Token': 'T'}


def wait(c, j):
    for _ in range(400):
        x = c.get(f'/api/jobs/{j["id"]}', headers=H).json()
        if x['status'] not in ('queued', 'running'):
            return x
        time.sleep(0.05)
    raise AssertionError('timeout')


def test_four_eyes_workflow(tmp_path):
    s = services(tmp_path)
    cid = s.create_case(PERSON)['id']
    k = s.add_manual_candidate(cid, 'John Michael Example', {'dob': '1970-02-20'})
    with pytest.raises(Invalid):
        s.set_four_eyes(True, ['Positive Match'])  # needs a supervisor first
    s.add_supervisor('Maria Supervisor', 'pin-123456')
    s.set_four_eyes(True, ['Positive Match'])
    d = s.save_decision(cid, k['id'], 'Positive Match', 'Passport and DOB confirmed against list record.', ['Fictional passport review'])['decision']
    assert d['review_status'] == 'Awaiting supervisor approval'
    assert s.dashboard()['awaiting_approval']
    with pytest.raises(Invalid):
        s.review_decision(cid, d['id'], 'Maria Supervisor', 'wrong-pin', 'Approved')
    with pytest.raises(Invalid):
        s.review_decision(cid, d['id'], 'Maria Supervisor', 'pin-123456', 'Returned to analyst', 'no')
    k2 = s.review_decision(cid, d['id'], 'Maria Supervisor', 'pin-123456', 'Returned to analyst', 'Need certified passport copy first.')
    assert k2['decision']['review_status'] == 'Returned to analyst' and k2['decision']['reviews'][0]['comment'].startswith('Need')
    with pytest.raises(Invalid):
        s.review_decision(cid, d['id'], 'Maria Supervisor', 'pin-123456', 'Approved')  # already reviewed
    d2 = s.save_decision(cid, k['id'], 'False Positive', 'Certified passport shows a different date of birth.')['decision']
    assert d2['review_status'] == 'Not required'
    assert s.db.verify_audit()['ok']


def test_supervisor_cannot_be_the_analyst(tmp_path):
    s = services(tmp_path)
    cid = s.create_case(PERSON)['id']
    k = s.add_manual_candidate(cid, 'John Michael Example')
    s.add_supervisor(dbmod.analyst(), 'pin-123456')
    s.set_four_eyes(True, ['Possible Match'])
    d = s.save_decision(cid, k['id'], 'Possible Match', 'Name agrees, DOB missing — request documents.')['decision']
    with pytest.raises(Invalid, match='different person'):
        s.review_decision(cid, d['id'], dbmod.analyst(), 'pin-123456', 'Approved')


def test_migration_from_v1_keeps_data(tmp_path):
    # Build a schema-v1 database, then open it with the current version.
    from aml_intel.security import crypto
    crypto.init(tmp_path)
    con = sqlite3.connect(tmp_path / 'aml_intelligence.sqlite3')
    con.executescript('BEGIN;' + dbmod.MIGRATIONS[1] + 'PRAGMA user_version=1; COMMIT;')
    con.execute("INSERT INTO cases(ref,subject_type,status,is_demo,created_at,updated_at,data) VALUES('AML-2026-00001','individual','Open',0,'x','x',?)",
                (crypto.encrypt_json(dict(full_name='Old Case', subject_type='individual')),))
    con.commit()
    con.close()
    s = services(tmp_path)
    assert s.db.one('PRAGMA user_version')[0] == dbmod.SCHEMA_VERSION
    assert s.list_cases()[0]['profile']['full_name'] == 'Old Case'
    assert list(tmp_path.glob('*.pre-migration-v1.sqlite3'))


def test_opensanctions_parsing_and_payload():
    sent = {}

    def post(body, key):
        sent.update(body=body, key=key)
        return {'responses': {'q1': {'results': [{'id': 'NK-abc', 'caption': 'Ivan Example', 'score': 0.93, 'datasets': ['us_ofac_sdn'],
                                                   'properties': {'topics': ['sanction'], 'birthDate': ['1961-03-12']}, 'last_change': '2026-01-02T00:00'}]}}}
    rows = opensanctions.query('Ivan Example', 'KEY', True, post=post)
    assert sent['body']['queries']['q1'] == {'schema': 'Person', 'properties': {'name': ['Ivan Example']}}  # name only
    assert rows[0]['url'] == 'https://www.opensanctions.org/entities/NK-abc/' and 'not an identity probability' in rows[0]['detail']
    with pytest.raises(ValueError):
        opensanctions.query('Ivan Example', 'KEY', post=lambda b, k: {'oops': 1})


def test_openai_connection_test_selects_model(tmp_path):
    s = services(tmp_path)
    s.db.set_secret('openai', 'sk-test')
    r = ai.test_connection(s.db, transport=lambda: {'data': [{'id': 'gpt-4o-mini'}, {'id': 'gpt-4o-realtime-preview'}, {'id': 'whisper-1'}, {'id': 'gpt-4.1-mini'}]})
    assert r['models'] == ['gpt-4.1-mini', 'gpt-4o-mini'] and r['selected'] == 'gpt-4.1-mini'
    assert ai.settings_view(s.db)['last_test']['ok']


def test_model_refusal_rejected(tmp_path):
    s = services(tmp_path)
    s.db.set_setting('ai', dict(enabled=True, authorised=True, model='m', monthly_limit_usd=5))
    s.db.set_secret('openai', 'sk')
    with pytest.raises(ai.AIRejected):
        ai.review(s.db, PERSON, dict(name='x', attributes={}), [], transport=lambda *a: {'choices': [{'message': {'content': None, 'refusal': 'no'}}]})


def test_logo_normalisation_and_host_lock():
    from PIL import Image
    b = io.BytesIO()
    Image.new('RGB', (900, 300), 'red').save(b, format='JPEG')
    png = branding.normalise_image(b.getvalue())
    assert png[:4] == b'\x89PNG'
    with pytest.raises(Exception):
        branding.normalise_image(b'<svg/>')
    with pytest.raises(ValueError):
        branding._NoRedirect().redirect_request(None, None, 302, '', {}, 'https://evil.example/logo.jpg')


def test_non_latin_names():
    assert names.compare_names(['王小明'], ['Wang Xiaoming'])['key'] == 'variation'
    r = names.compare_names(['דוד כהן'], ['David Cohen'])
    assert r['key'] == 'verify'  # vowel-less script is never a contradiction


def test_scheduler_reports_unsupported_off_windows():
    if not scheduler.supported():
        assert scheduler.status()['supported'] is False
        with pytest.raises(RuntimeError):
            scheduler.enable('07:30')


def test_selftest_and_quit_endpoints(tmp_path):
    stopped = []
    c = TestClient(create_app(tmp_path, token='T', allowed_hosts={'testserver'}, on_shutdown=lambda: stopped.append(1), fetch_logo=False))
    c.put('/api/settings', headers=H, json=dict(research_sources=['GOV.UK Search']))
    with patch('aml_intel.screening.sanctions._download', side_effect=OSError('blocked')), \
         patch('aml_intel.research.open_web.get_json', side_effect=ValueError('Network failure')), \
         patch('aml_intel.branding.fetch_official', side_effect=OSError('blocked')):
        j = wait(c, c.post('/api/selftest', headers=H).json())
    assert j['status'] == 'completed'
    r = j['result']
    assert all(not v['ok'] for v in r['lists'].values()) and 'OFAC_CONS' in r['lists']
    assert r['research']['GOV.UK Search']['ok'] is False
    assert c.get('/api/selftest/last', headers=H).json()['at']
    assert c.post('/api/shutdown', headers=H).json()['stopping']
    time.sleep(0.8)
    assert stopped


def test_scheduled_rescreen_logged(tmp_path):
    from aml_intel import bulk
    s = services(tmp_path)
    cid = s.create_case(PERSON)['id']
    s.set_case_meta(cid, review_due='2000-01-01')
    r = bulk.rescreen(s, offline=True, scheduled=True)
    assert r['cases'] == 1 and s.db.get_setting('monitoring_log')[0]['mode'].startswith('Scheduled')
    assert s.list_runs(cid, 'sanctions')[0]['complete'] is False  # lists unavailable -> incomplete, never clear
