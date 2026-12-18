"""Run from the project root with backend on PYTHONPATH. Uses loopback and temporary, fictional cases."""
import http.cookiejar
import io
import json
import re
import socket
import tempfile
import threading
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

import uvicorn
from aml_intel.api.app import create_app
from aml_intel.demo.generate import DEMO_PROFILE, build_pdf


def run(mode, path):
    app = create_app(path, allowed_hosts={'127.0.0.1'}, start_scheduler=False, fetch_logo=False, mode=mode)
    username, password = 'fictional', 'Training-Account-Only-27'
    if mode=='web':
        app.state.accounts.create_user(username,'Analyst',password,'Fictional Analyst',actor='test',must_change=False)
    sock=socket.socket()
    sock.bind(('127.0.0.1',0))
    url='http://127.0.0.1:%s/'%sock.getsockname()[1]
    server=uvicorn.Server(uvicorn.Config(app,log_level='error',access_log=False))
    thread=threading.Thread(target=server.run,kwargs={'sockets':[sock]},daemon=True)
    thread.start()
    for _ in range(120):
        if server.started:break
        time.sleep(.05)
    assert server.started
    headers={}
    client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def call(endpoint,data=None,method=None,status=200,raw=False):
        h=headers.copy()
        if isinstance(data,bytes):
            h['Content-Type']='multipart/form-data; boundary=FictionalForm'
        elif data is not None:
            data=json.dumps(data).encode()
            h['Content-Type']='application/json'
        req=urllib.request.Request(url+'api/'+endpoint,data,headers=h,method=method)
        try:
            resp=client.open(req,timeout=30)
        except urllib.error.HTTPError as err:
            resp=err
        with resp:
            body=resp.read()
            assert resp.status==status,(endpoint,resp.status,body[:220])
            return body if raw else json.loads(body)
    try:
        index=client.open(url).read().decode()
        assert 'name="aml-mode" content="'+mode+'"' in index
        for asset in re.findall(r'(?:src|href)="(/assets/[^"]+)"',index):
            assert len(client.open(url+asset[1:]).read())>3000
        call('cases',status=401)
        if mode=='web':
            result=call('auth/login',dict(username=username,password=password))
            call('cases',{},status=403)
            headers['X-AML-CSRF']=result['csrf']
            assert call('auth/status')['user']['role']=='Analyst'
            call('admin/users',status=403)
        else:
            headers['X-AML-Token']=re.search('name="aml-token" content="([^"]+)"',index)[1]
        from aml_intel.config import VERSION
        assert call('health')['version']==VERSION
        print(mode,'access checks passed',flush=True)
        create={'profile':DEMO_PROFILE,'request_id':'a'*32}
        c=call('cases',create)
        same=call('cases',create)
        assert same['id']==c['id'] and same['already_saved'] and 'search_token' not in same
        call('cases',dict(create,profile=dict(DEMO_PROFILE,full_name='Fictional Different Name')),status=400)
        call('desktop/window',status=404)
        path='cases/'+str(c['id'])
        pdf=build_pdf()
        payload=(b'--FictionalForm\r\nContent-Disposition: form-data; name="files"; filename="training.pdf"\r\n'
                 b'Content-Type: application/pdf\r\n\r\n'+pdf+b'\r\n--FictionalForm--\r\n')
        if mode=='web':
            call('admin/resolution',status=403)
            call(path+'/resolution/verify',{},status=403)
        else:
            assert not call('admin/resolution')['enabled']
        from helpers import make_pdf
        card=make_pdf([['Full name: Elena Varga','Mother name: Fictional Elena','Nationality: Cyprus']])
        body=(b'--FictionalForm\r\nContent-Disposition: form-data; name="kind"\r\n\r\nPassport\r\n'+
              payload.replace(b'name="files"',b'name="file"').replace(pdf,card))
        asset=call(path+'/identity',body)
        assert call(path+'/identity')[0]['id']==asset['id']
        assert call(path+'/identity/'+str(asset['id'])+'/file',raw=True)==card
        assert call(path+'/resolution/run',{})['automatic']==0
        print(mode,'verified identity file access, roles, recheck',flush=True)
        job=call(path+'/documents',payload)
        for _ in range(200):
            j=call('jobs/'+str(job['id']))
            if j['status'] not in ['queued','running','pending']:break
            time.sleep(.1)
        assert j['status']=='completed' and j['result'][0]['candidates']==4,str(j)[:480]
        c=call(path)
        doc=path+'/documents/'+str(c['documents'][0]['id'])
        assert call(doc+'/file',raw=True)==pdf
        assert call(doc+'/pages/1.png',raw=True).startswith(b'\x89PNG')
        assert len(call(doc+'/pages'))==3
        assert [x['review']['group'] for x in c['candidates']]==['matches','matches','followup','followup']
        call(path+'/report?format=json&scope=positive',status=400)
        assert len(call(path+'/report?format=json&scope=shortlist')['candidates'])==2
        print(mode,'uploaded PDF, original bytes, pages, four screening results',flush=True)
        first=path+'/candidates/'+str(c['candidates'][0]['id'])
        assert call(first+'/resolution')[0]['kind']=='assessment'
        evidence=call(path+'/report?format=json&candidates='+str(c['candidates'][0]['id']))
        assert len(evidence['candidates'])==1 and 'Agreement' in evidence['candidates'][0]['narrative'][0]
        assert call(path+'/report?format=pdf&candidates='+str(c['candidates'][0]['id']),raw=True).startswith(b'%PDF')
        from unittest.mock import patch
        from aml_intel.ai import orchestrator as ai
        db=app.state.svc.db
        with patch.object(ai,'_transport') as net:
            db.set_setting('ai',dict(enabled=True,authorised=True,model='test-model',monthly_limit_usd=1.0))
            db.set_secret('openai','fictional-test-key')
            payload_ai=dict(points=[dict(statement='Compare the listed name.',kind='fact',citations=['C1','E1'])],
                    contradictions=[],verification_steps=['Check the original'],uncertainty='Fictional example')
            net.return_value=dict(choices=[dict(message=dict(content=json.dumps(payload_ai)))],
                    usage=dict(prompt_tokens=80,completion_tokens=20))
            args=dict(action='ai_review',case_id=c['id'],params=dict(candidate_id=c['candidates'][0]['id']))
            disclosure=call('disclosure/preview',args)
            answer=call(first+'/ai-review',dict(disclosure_id=disclosure['id']))
            assert answer['scoring']['agreement']==c['candidates'][0]['resolution']['grade']
            call(first+'/ai-review',dict(disclosure_id=disclosure['id']),status=400)
            assert net.call_count==1
            document=call(path+'/report?format=json')
            assert document['candidates'][0]['assisted_review']['model']=='test-model'
            assert 'Fictional example' in str(document['candidates'][0]['narrative'])
            db.set_setting('ai',dict(enabled=False,authorised=False))
            print(mode,'simulated AI review, one-time disclosure and export verified',flush=True)
        draft=dict(decision='Possible Match',rationale='Check the original training ID document.',references=['training.pdf p.1'],expected_decision_id=None)
        call(first+'/draft',draft,'PUT')
        assert call(path)['candidates'][0]['draft']['rationale']==draft['rationale']
        call(path,{'status':'Closed'},'PATCH',400)
        call(first+'/decisions',dict(draft,decision='Positive Match',references=[]),status=400)
        decision=call(first+'/decisions',dict(draft,decision='Positive Match',rationale='Fictional training review confirms the matching identifier on page one.'))
        assert decision['review']['label']=='Positive Match'
        approved=call(path+'/report?format=json&scope=positive')
        assert len(approved['candidates'])==1 and approved['candidates'][0]['review']['label']=='Positive Match'
        call(first+'/draft',draft,'PUT',400)
        # Keep incomplete demo records open. Use a separate controlled case for the full close/reopen path.
        for fmt in ['pdf','docx','xlsx','html','json']:
            data=call(path+'/report?format='+fmt,raw=True)
            if fmt=='pdf':assert data.startswith(b'%PDF')
            if fmt in ['docx','xlsx']:
                with zipfile.ZipFile(io.BytesIO(data)) as archive:
                    assert archive.testzip() is None
                    assert any(b'Positive Match' in archive.read(n) for n in archive.namelist() if n.endswith('xml'))
            if fmt in ['html','json']:
                assert b'Positive Match' in data and c['ref'].encode() in data
            print(mode,fmt,len(data),flush=True)
        from test_triage import PROFILE, report
        bulk='cases/'+str(call('cases',{'profile':PROFILE})['id'])
        job=call(bulk+'/documents',payload.replace(pdf,report(30)))
        for _ in range(250):
            j=call('jobs/'+str(job['id']))
            if j['status'] not in ['queued','running','pending']:break
            time.sleep(.1)
        assert j['status']=='completed'
        batch=call(bulk)
        assert batch['triage']['groups']==dict(full=29,priority=1)
        csv=call(bulk+'/birth-evidence',raw=True).decode().replace(',,,',',1987-08-26,Fictional register p.2,',1)
        check={'csv':csv,'snapshot':batch['triage']['snapshot']}
        preview=call(bulk+'/birth-evidence',check)
        assert len(preview['rows'])==1
        assert call(bulk+'/birth-evidence',dict(check,confirm=True,token=preview['token']))['count']==1
        batch=call(bulk)
        assert batch['triage']['matching_identifier']==1
        action={'snapshot':batch['triage']['snapshot'],'action':'verify_dob','confirm':True,
                'rationale':'Find the original civil registry entries for the fictional names.','source':'Fictional registry',
                'ids':[k['id'] for k in batch['candidates'][1:5]]}
        call(bulk+'/group-review',action,status=400)
        action['action']='request'
        assert call(bulk+'/group-review',action)['count']==4
        call(bulk+'/group-review',action,status=400)
        call(bulk,{'status':'Closed'},'PATCH',400)
        print(mode,'30-record shortlist, date enrichment, group action, stale retry and closure guard passed',flush=True)
        c2=call('cases',{'profile':dict(subject_type='individual',full_name='Fictional Example',dob='1980-04-04')})
        second='cases/'+str(c2['id'])
        k=call(second+'/candidates',{'name':'Fictional Example','attributes':{'dob':'1950-01-01'}})
        r=call(second+'/candidates/'+str(k['id'])+'/decisions',dict(decision='False Positive',rationale='Verified the fictional civil records show two distinct individuals born in 1950 and 1980.'))
        assert r['review']['group']=='excluded'
        assert b'False Positive' in call(second+'/report?format=html',raw=True)
        assert call(second,{'status':'Closed'},'PATCH')['status']=='Closed'
        assert call(second,{'status':'In review'},'PATCH')['status']=='In review'
        assert call(second)['candidates'][0]['decision_history'][0]['decision']=='False Positive'
        assert call('work')['items']
        if mode=='web':
            call('auth/logout',{})
            call('cases',status=401)
        print(mode,'PASS',flush=True)
    finally:
        server.should_exit=True
        thread.join(timeout=8)
        app.state.svc.db.conn().close()


if __name__=='__main__':
    import sys
    import subprocess
    if len(sys.argv)>2:
        run(sys.argv[1],Path(sys.argv[2]))
    else:
        for mode in ('desktop','web'):
            with tempfile.TemporaryDirectory() as temp:
                # The worker process owns all SQLite connections, including job and request threads.
                subprocess.run([sys.executable,__file__,mode,temp],check=True)
