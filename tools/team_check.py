"""Local multi-user exercise with fictional accounts and no external API calls.
Run: python tools/team_check.py [--users 35]. No persistent server or production database.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import http.client
import json
from pathlib import Path
import secrets
import socket
import sys
import tempfile
import threading
import time
from unittest.mock import patch

import uvicorn

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from aml_intel.api.app import create_app
from aml_intel.ai import orchestrator


def exercise(folder, users):
    app = create_app(folder, mode='web', fetch_logo=False, allowed_hosts={'127.0.0.1'})
    svc = app.state.svc
    svc.db.set_setting('app', dict(offline_mode=True))
    password = secrets.token_urlsafe(24) + 'X2!'
    people = [f'testuser{i:02}' for i in range(users)]
    for i, user in enumerate(people):
        app.state.accounts.create_user(user, 'Analyst', password, f'Test {i}', actor='fixture', must_change=False)
        cid = svc.create_case(dict(full_name=f'Fictional Customer {i}'))['id']
        svc.set_case_work(cid, assignee=user)
        svc.add_manual_candidate(cid, f'Fictional Candidate {i}')
    cid = svc.create_case(dict(full_name='Sample Shared Customer'))['id']
    svc.set_case_work(cid, assignee=None)
    kid = svc.add_manual_candidate(cid, 'Test Listed Person')['id']
    hit = f'/cases/{cid}/candidates/{kid}'
    barrier = threading.Barrier(users, timeout=30)
    sock = socket.socket()
    sock.bind(('127.0.0.1', 0))
    server = uvicorn.Server(uvicorn.Config(app, log_level='error', access_log=False))
    thread = threading.Thread(target=server.run, kwargs={'sockets':[sock]}, daemon=True)
    thread.start()
    start = time.monotonic()
    while not server.started:
        if not thread.is_alive() or time.monotonic()-start > 10:
            raise RuntimeError('Test server did not start.')
        time.sleep(.025)

    def visit(user):
        client = http.client.HTTPConnection(*sock.getsockname(), timeout=30)
        headers = {'Content-Type':'application/json'}
        timings = []
        def request(path, method='GET', payload=None, expected=(200,)):
            start = time.perf_counter()
            client.request(method, '/api'+path, None if payload is None else json.dumps(payload), headers)
            r = client.getresponse()
            result = json.loads(r.read())
            if r.status not in expected:
                raise RuntimeError((path, r.status, result))
            if r.getheader('Set-Cookie'):
                headers['Cookie'] = r.getheader('Set-Cookie').split(';')[0]
            if path != '/auth/login':
                timings.append(time.perf_counter()-start)
            return result
        try:
            auth = request('/auth/login','POST',dict(username=user,password=password))
            headers['X-AML-CSRF'] = auth['csrf']
            barrier.wait()
            assert request('/work')['me'] == user
            assert len(request('/team/case-index')) == users + 1
            r = request(f'/cases/{cid}/work','PATCH',dict(assignee=user,expected_assignee=None),(200,400))
            won = r.get('assignee') == user
            if not won:
                assert 'owner has changed' in r.get('detail','')
            request(hit+'/draft','PUT',dict(rationale=user+' private draft'))
            barrier.wait()
            draft = request(hit)['draft']
            assert draft['rationale'] == user+' private draft'
            return won, timings
        except Exception:
            barrier.abort()
            raise
        finally:
            client.close()
    try:
        # Keep key/account setup separate from the simultaneous work-queue requests.
        with ThreadPoolExecutor(max_workers=users) as pool:
            outcomes = list(pool.map(visit,people))
        assert sum(won for won,_ in outcomes) == 1
        verify = svc.db.verify_audit()
        assert verify['ok'] and svc.db.one('SELECT COUNT(*) FROM team_drafts')[0] == users
        times = sorted(t for _,timings in outcomes for t in timings)
        print(f'{users} authenticated users, {len(times)} concurrent-workflow requests, one successful case claim, '
              f'{users} distinct private drafts, {verify["checked"]} audit records verified.')
        print(f'Local p95 excluding login: {times[int(.95*len(times))]*1000:.0f} ms. Synthetic workload only.')
        # Exercise the entire assistant route with a stub, even if a real account key exists.
        svc.db.set_setting('app', dict(offline_mode=False))
        svc.db.set_secret('openai','fictional-test-key')
        svc.db.set_setting('ai',dict(enabled=True,authorised=True))
        with patch.object(orchestrator, '_http', return_value=dict(status='completed',usage=dict(input_tokens=20,output_tokens=9),
                   output=[dict(type='message',content=[dict(type='output_text',text='Review supporting evidence.')])])) as transport:
            conn = http.client.HTTPConnection(*sock.getsockname(), timeout=10)
            hdr = {'Content-Type':'application/json'}
            def post(path, body, expected=200):
                conn.request('POST','/api/'+path,json.dumps(body),hdr)
                res = conn.getresponse()
                obj = json.loads(res.read())
                assert res.status == expected, obj
                if res.getheader('Set-Cookie'):
                    hdr['Cookie'] = res.getheader('Set-Cookie').split(';')[0]
                return obj
            hdr['X-AML-CSRF'] = post('auth/login',dict(username=people[0],password=password))['csrf']
            q = dict(question='How should I document a discrepancy?')
            post('assistant',q,400)
            did = post('disclosure/preview',dict(action='assistant',params=q))['id']
            q['disclosure_id'] = did
            assert post('assistant',q)['answer']=='Review supporting evidence.'
            post('assistant',q,400)
            assert transport.call_count==1 and svc.db.verify_audit()['ok']
            conn.close()
            print('Assistant request, single-use confirmation and response verified with simulated transport.')
    finally:
        server.should_exit = True
        thread.join(timeout=10)
        svc.db.conn().close()
        sock.close()


if __name__ == '__main__':
    import os
    parser = argparse.ArgumentParser()
    parser.add_argument('--users',type=int,default=35)
    n = parser.parse_args().users
    if not 1 <= n <= 100:
        parser.error('Choose 1 to 100 fictional users.')
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as folder:
        # Isolate test-only credentials and data from any existing installation.
        for key in ('OPENAI_API_KEY','AML_DATA_KEY_FILE','AML_REQUIRE_MFA'):
            os.environ.pop(key,None)
        os.environ['AML_DATA_DIR'] = folder
        exercise(folder,n)
