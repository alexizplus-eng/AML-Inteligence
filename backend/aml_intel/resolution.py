"""Versioned evidence assessment, attestation and policy-controlled exclusions."""
import hashlib
import json
import re
from datetime import datetime, timezone

from .identity import context
from .services import Invalid
from .storage.db import now, analyst
from .security import crypto
from .triage import _date
from .screening import sanctions

DEFAULT=dict(enabled=False,match_grade=2,min_conflicts=2,year_gap=2,retention_days=0,
             prompt_search=True,local_model='',scheme='',require_search=True)
SCHEMA="""
CREATE TABLE IF NOT EXISTS identity_assets(
 id INTEGER PRIMARY KEY AUTOINCREMENT,case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
 candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,created_at TEXT NOT NULL,meta BLOB NOT NULL,body BLOB NOT NULL);
CREATE INDEX IF NOT EXISTS ix_identity_assets ON identity_assets(case_id,id);
CREATE TABLE IF NOT EXISTS identity_events(
 id INTEGER PRIMARY KEY AUTOINCREMENT,case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
 candidate_id INTEGER REFERENCES candidates(id) ON DELETE CASCADE,kind TEXT NOT NULL,created_at TEXT NOT NULL,
 actor TEXT NOT NULL, data BLOB NOT NULL);
CREATE INDEX IF NOT EXISTS ix_identity_events ON identity_events(case_id,kind,id);
"""


def policy(db):
    return {**DEFAULT,**(db.get_setting('resolution_policy') or {})}


def configure(svc,body):
    cfg={**DEFAULT,**{k:v for k,v in body.items() if k in DEFAULT}}
    for key in ('enabled','prompt_search','require_search'):
        if type(cfg[key])!=bool:
            raise Invalid('Choose a valid on or off setting.')
    for key,lo,hi in [('match_grade',2,3),('min_conflicts',2,3),('year_gap',1,40),('retention_days',0,3650)]:
        if type(cfg[key])!=int or not lo<=cfg[key]<=hi:
            raise Invalid(f'{key.replace("_"," ")} must be between {lo} and {hi}.')
    cfg['scheme']=str(cfg['scheme']).strip().upper()
    if (cfg['enabled'] or cfg['scheme']) and not re.fullmatch('[A-Z]{2,3}-[A-Z0-9_-]{2,24}',cfg['scheme']):
        raise Invalid('Specify the approved fixed national identifier scheme, including the issuer country, such as XX-CIVIL.')
    model=cfg['local_model']
    if not isinstance(model,str) or (model and (not re.fullmatch(r'[A-Za-z0-9._:-]{1,80}',model) or 'cloud' in model.lower())):
        raise Invalid('Only a local model name is allowed.')
    if cfg['enabled'] and body.get('authorised') is not True:
        raise Invalid('Confirm that the exclusion rule and identifier scheme have been approved.')
    with svc.db.tx() as c:
        previous=policy(svc.db)
        c.execute('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
                  ('resolution_policy',json.dumps(cfg)))
        svc.db.audit('resolution.policy',None,dict(version=context.VERSION,previous=previous,current=cfg),conn=c)
        if previous!=cfg:
            for case in c.execute("SELECT id FROM cases WHERE status!='Closed'").fetchall():
                invalidate(svc,c,case['id'],'Resolution policy changed. Reassess the recorded exclusion.')
    return cfg


def fingerprint(data):
    return crypto.mac(json.dumps(data,sort_keys=True,default=str).encode())


def event(svc,c,cid,kind,data,kid=None,log=True):
    blob=crypto.encrypt_json(data)
    eid=c.execute('INSERT INTO identity_events(case_id,candidate_id,kind,created_at,actor,data) VALUES(?,?,?,?,?,?)',
                  (cid,kid,kind,now(),analyst(),blob)).lastrowid
    if log:
        svc.db.audit('identity.'+kind,cid,dict(event_id=eid,candidate_id=kid,digest=hashlib.sha256(blob).hexdigest()),conn=c)
    return eid


def latest(svc,cid,kind):
    r=svc.db.one('SELECT * FROM identity_events WHERE case_id=? AND kind=? ORDER BY id DESC LIMIT 1',(cid,kind))
    return dict(**crypto.decrypt_json(r['data']),event_id=r['id'],at=r['created_at'],by=r['actor']) if r else {}


def invalidate(svc,c,cid,reason,kid=None):
    if svc._case_row(cid)['status']=='Closed':
        return
    sql="""SELECT d.* FROM decisions d JOIN candidates k ON d.candidate_id=k.id
           WHERE k.state='active' AND k.case_id=? AND d.decision='False Positive'
           AND d.id=(SELECT MAX(id) FROM decisions WHERE candidate_id=k.id)"""
    for d in c.execute(sql,(cid,)).fetchall():
        if (kid is None or kid==d['candidate_id']) and crypto.decrypt_json(d['data']).get('automatic'):
            svc._require_new_review(c,cid,d['candidate_id'],reason)


def _number(raw):
    s=re.sub(r'[- ]','','' if raw is None else str(raw)).upper()
    if (not re.fullmatch(r'[A-Z0-9]{7,24}',s) or not re.search(r'[0-9]{3}',s)
            or len(set(s))<4 or re.search('UNKNOWN|MISSING|REDACT|XXXX|SAMPLE|PENDING',s)):
        return None
    return s


def _identity(p):
    ids=p.get('id_numbers') or []
    return _number(ids[0].get('number')) if len(ids)==1 and ids[0].get('type')=='National ID' else None


def _current_screen(svc,cid,profile):
    r=svc.db.one("SELECT * FROM runs WHERE case_id=? AND kind IN ('sanctions','local_sources') ORDER BY id DESC LIMIT 1",(cid,))
    if not r:
        return None
    data=crypto.decrypt_json(r['data'])
    if (data.get('profile_key')!=fingerprint(profile) or not data.get('complete') or data.get('results')!=[]
        or data.get('threshold',1)>0.85 or not set(sanctions.LISTS)<=set(data.get('sources',{}))):
        return None
    try:
        if not all(sanctions.completed(data['sources'][key]) and sanctions._fresh(data['sources'][key].get('list'))
                   for key in sanctions.LISTS):
            return None
    except (ValueError,TypeError,KeyError):
        return None
    return r['id']


def search_status(svc,cid,p):
    from .research.proactive import plan
    from .research.engine import DEFAULT_ENABLED
    result=latest(svc,cid,'public_result')
    start=latest(svc,cid,'public_started')
    if not result and not start:
        return {}
    if not result or start.get('event_id',0)>result.get('event_id',0) or (start and result.get('start_id')!=start['event_id']):
        return dict(stale=True,complete=False,at=start['at'],queries=start['queries'],sources={},
                    items=[],leads=0,unfinished=True)
    age=(datetime.now(timezone.utc)-datetime.fromisoformat(result['at'])).total_seconds()
    st={'research_sources':DEFAULT_ENABLED,**(svc.db.get_setting('app',{}) or {})}
    expected=plan(p,st)
    result['stale']=bool(result['profile_key']!=fingerprint(p) or not 0<=age<86400
                         or result.get('queries')!=expected or not expected)
    return result


def active_automatic(svc,cid):
    rows=svc.db.query("""SELECT d.data,d.candidate_id,k.document_id FROM decisions d JOIN candidates k ON d.candidate_id=k.id
           WHERE k.state='active' AND k.case_id=? AND d.decision='False Positive'
           AND d.id=(SELECT MAX(id) FROM decisions WHERE candidate_id=k.id)""",(cid,))
    return [r for r in rows if crypto.decrypt_json(r['data']).get('automatic')]


def guard_closure(svc,cid):
    records=active_automatic(svc,cid)
    if not records:
        return
    env=environment(svc,cid,svc._profile(cid),policy(svc.db))
    if env['reasons'] or any(r['document_id'] not in env['documents'] for r in records):
        raise Invalid('Automatic exclusions need a fresh check before closure. '+(' '.join(env['reasons']) or 'Check the report source.')+' Use Recheck case.')


def environment(svc,cid,p,cfg):
    case=svc._case_row(cid)
    key=fingerprint(p)
    proof=latest(svc,cid,'customer_verified')
    screen=_current_screen(svc,cid,p)
    search=search_status(svc,cid,p)
    reasons=[]
    if not cfg['enabled']:
        reasons.append('Automatic exclusion is off.')
    if case['status'] not in ('Open','In review') or case['risk_level']!='Low' or case['is_demo'] or p.get('subject_type')!='individual':
        reasons.append('Only open, low-risk individual cases qualify.')
    if not screen:
        reasons.append('A current check of all configured official lists with no hits is required.')
    if (cfg['require_search'] or search) and (not search.get('complete') or search.get('stale') or search.get('leads')!=0):
        reasons.append('The public search is incomplete or has leads to review.')
    from .research.report import blocks_exclusion
    if blocks_exclusion(svc,cid):
        reasons.append('The report search has open leads or incomplete coverage.')
    if svc.db.one('SELECT 1 FROM findings WHERE case_id=? LIMIT 1',(cid,)):
        reasons.append('Research findings require a person to review this case.')
    if svc.db.one('SELECT 1 FROM tasks WHERE case_id=? AND done=0 LIMIT 1',(cid,)):
        reasons.append('Outstanding tasks require review.')
    if (proof.get('profile_key')!=key or not proof.get('scheme') or proof.get('scheme')!=cfg['scheme']
        or not _identity(p) or not _date(p.get('dob'))):
        reasons.append('Verify one permanent national identifier and full birth date from the customer original.')
    checks={}
    documents={r['id']:r for r in svc.db.query('SELECT id,data,sha256 FROM documents WHERE case_id=?',(cid,))}
    for r in svc.db.query("SELECT id,data,actor FROM identity_events WHERE case_id=? AND kind='report_verified' ORDER BY id",(cid,)):
        v=crypto.decrypt_json(r['data'])
        d=documents.get(v['document'])
        if d and v.get('customer_proof')==proof.get('event_id') and v.get('scheme')==cfg['scheme'] and v.get('sha256')==d['sha256'] and v.get('profile_key')==key:
            meta=crypto.decrypt_json(d['data'])
            if not meta.get('warnings') and not meta.get('injection') and not meta.get('ocr_pages'):
                checks[d['id']]=dict(**v,event_id=r['id'],by=r['actor'])
    return dict(reasons=reasons,proof=proof,documents=checks,screen=screen,search=search.get('event_id'))


def eligible(p,k,cfg,env):
    if env['reasons']:
        return False
    v=env['documents'].get(k.get('document_id'))
    if (not v or k['decision'] or k.get('draft') or k['origin']!='extracted' or k.get('warnings') or k.get('history')
            or k.get('links') or k.get('parent_ids') or k.get('prior_clearance') or k.get('finding_count')):
        return False
    if k['resolution']['age_concern']:
        return False
    return conflicting_identifiers(p,k,cfg)


def conflicting_identifiers(p,k,cfg):
    """Evidence check only. Never sufficient authority to decide or close a case."""
    x=k['resolution']
    if (x['flags'] or x['strong'] or x['partials'] or x['additional'] or x['code']!='likely'
            or (x.get('extra_name') or {}).get('alias')
            or any(t['key']=='parent_unspecified' or t['status'] in ('verify','partial','variation') for t in x['comparisons'])
            or any(t['status']=='exact' for t in x['comparisons']) or k['triage'].get('extra')
            or re.search(r'positive|sanction|pep|confirmed|escalat',k.get('provider_classification') or '',re.I)):
        return False
    if any(context.HIGH.search(l.get('text','')) or context.SENIOR.search(l.get('text','')) for l in k.get('lines',[])):
        return False
    rows={r['key']:r for r in k['assessment']['attributes']}
    if any(rows.get(key,{}).get('status_key')!='contradictory' for key in ('dob','id_number')):
        return False
    if rows.get('entity_type',{}).get('status_key')!='exact':
        return False
    attrs=k['attributes']
    for key in ('dob','id_number','reference_id'):
        vals=attrs.get(key,[])
        if len(vals)!=1 or vals[0].get('source')!='extracted' or not vals[0].get('page') or vals[0].get('document')!=k['document_id']:
            return False
    if any(attrs.get(key) for key in ('passport','passport_number','other_ids','national_id')):
        return False
    identity=attrs['id_number'][0]
    a,b=_identity(p),_number(identity['value'])
    m=re.fullmatch(r'national (?:id|identification)(?: number)?\s*:\s*([a-z0-9 -]+)',identity.get('evidence',''),re.I)
    if not m or _number(m[1])!=b or not a or not b or len(a)!=len(b) or a.lstrip('0')==b.lstrip('0') or sum(x!=y for x,y in zip(a,b))<3:
        return False
    if [v.isdigit() for v in a]!=[v.isdigit() for v in b]:
        return False
    d=attrs['dob'][0]
    birth,other=_date(p.get('dob')),_date(d['value'])
    if not re.fullmatch(r'(?:date of birth|dob)\s*:\s*'+re.escape(d['value']),d.get('evidence',''),re.I):
        return False
    if not birth or not other or abs(birth.year-other.year)<cfg['year_gap'] or (birth.month,birth.day)==(other.month,other.day):
        return False
    if cfg['min_conflicts']==3 and not any(r['status']=='contradictory' and r['key'] in ('father_name','mother_name')
            and len(r['customer'].split())>=2 and len(r['listed'].split())>=2 and len(r['evidence'])==1
            and r['evidence'][0].get('page') for r in x['comparisons']):
        return False
    return True


def focus(k, x):
    """Order the review desk without changing any decision or closure condition."""
    decision = k.get('decision') or {}
    parent = next((v for v in x['comparisons'] if v['parent_difference'] or
                   (v['key'] in ('father_name','mother_name') and v['status']=='contradictory')), None)
    timed = next((v for v in x['timeline'] if v['concern']), None)
    extra = x.get('extra_name')
    clues = []
    if timed:
        age = 'Before birth' if timed['age']=='Before birth' else 'Age '+timed['age']
        clues.append(f"{age} in {timed['date']}. {timed['description']}")
    if parent:
        clues.append(f"{parent['label']} differs. Customer record: {parent['customer']}. Report: {parent['listed']}.")
    if extra:
        clues.append(extra['reason'])
    if x['conflicts']:
        clues.append('Conflicting ' + ', '.join(x['conflicts']) + '.')
    if k['review']['complete']:
        bucket = 'confirmed' if x['code']=='positive' else 'excluded'
    elif decision or k.get('draft') or k.get('finding_count') or k.get('warnings') or k['triage'].get('check_boundary'):
        bucket = 'review'
    elif x['strong'] or x['partials'] or x['additional']:
        bucket = 'review'
    elif x['flags'] or x['age_concern']:
        bucket = 'sensitive'
    elif extra and extra['alias']:
        bucket = 'review'
    elif clues:
        bucket = 'differences'
    elif x['code']=='potential':
        bucket = 'review'
    else:
        bucket = 'evidence'
    reason = ' '.join(clues) or x['explanation']
    if x['strong'] and clues:
        reason = 'Agrees on ' + ', '.join(x['strong']) + '. ' + reason
    priority = bool(k['triage']['sensitive'] and not k['review']['complete'])
    if not k['review']['complete'] and x['flags']:
        listed = (k['triage'].get('reason') or {}).get('value')
        risk = (k['triage'].get('risk_line') or {}).get('text')
        if k['triage'].get('check_boundary'):
            reason = 'Possible overlap with another record. Verify the page boundary. ' + reason
        elif listed or risk:
            labels = [str(listed)] if listed else []
            if risk and (not listed or str(listed).casefold() not in risk.casefold()):
                labels.append(risk)
            reason = 'Report listing · ' + ' / '.join(labels)[:250] + '. ' + reason
        elif priority:
            reason = 'Sensitive listing. Check the original source. ' + reason
    if decision.get('review_status') in ('Awaiting supervisor approval','Returned to analyst'):
        reason = decision['review_status'] + '. ' + reason
    return dict(bucket=bucket, reason=reason, priority=priority, parent=bool(parent), chronology=bool(timed),
                extra_name=extra,
                page=timed.get('page') if timed else parent['evidence'][0].get('page') if parent else None)


def annotate(profile,records,cfg):
    for k in records:
        x=k['resolution']=context.describe(profile,k,cfg)
        if x['age_concern'] or k['triage']['sensitive']:
            k['triage']['action']='request' if not k['decision'] and not k['draft'] else None
        if x['code']=='potential' and not k['decision'] and k['review']['group']!='matches':
            k['review'].update(group='matches',label='Possible Match',next='Verify supporting details and resolve conflicts against the original sources.')
            k['triage'].update(code='supported',title='Supporting evidence',rank=9,action=None)
        if x['age_concern'] or x['family'] or x['timeline']:
            k['triage']['rank']-=1
        if x['code']=='likely' and not k['decision']:
            k['review']['next']='Check the conflicting identifiers and verify that both records refer to the correct subjects.'
        x['queue']=('matches' if x['code'] in ('positive','potential') else
                    'excluded' if x['code'] in ('auto','excluded') else 'followup')
        x['next']=k['review']['next']
        x['focus']=focus(k,x)
        x['focus']['country']=context.country_view(profile,k,x)


def run(svc,cid,reason,allow=True):
    """Snapshot and decide in one transaction. No stale evidence, drafts or human decisions can be replaced."""
    with svc.db.tx() as c:
        svc._require_open(cid)
        cfg=policy(svc.db)
        p=svc._profile(cid)
        ks=svc.list_candidates(cid)
        env=environment(svc,cid,p,cfg)
        reopened=0
        for row in active_automatic(svc,cid):
            if env['reasons'] or row['document_id'] not in env['documents']:
                svc._require_new_review(c,cid,row['candidate_id'],'The conditions for automatic exclusion no longer hold. Review the current evidence.')
                reopened+=1
        if reopened:
            ks=svc.list_candidates(cid)
        drafts={r[0] for r in c.execute('SELECT candidate_id FROM drafts UNION SELECT candidate_id FROM team_drafts')}
        assisted={r[0] for r in c.execute("SELECT DISTINCT candidate_id FROM identity_events WHERE case_id=? AND kind='ai_review'",(cid,))}
        refs={}
        for k in ks:
            for ref in k['attributes'].get('reference_id',[]):
                j=(k['document_id'],str(ref['value']).casefold())
                refs[j]=refs.get(j,0)+1
        rows=[]
        count=waiting=0
        for k in ks:
            x=k['resolution']
            item=dict(id=k['id'],seq=k['seq'],revision=k['review_revision'],evaluation=x,
                  attributes={f:[dict(value=v['value'],page=v.get('page'),source=v.get('source')) for v in vs]
                              for f,vs in k['attributes'].items() if f not in ('notes','urls')},
                  decision=(k['decision'] or {}).get('id'))
            if k['id'] in assisted:
                item['manual_reason']='Review AI citations before deciding.'
            if allow and k['id'] not in assisted and k['id'] not in drafts and eligible(p,k,cfg,env):
                ref=k['attributes']['reference_id'][0]['value']
                if refs[(k['document_id'],str(ref).casefold())]==1:
                    v=env['documents'][k['document_id']]
                    rationale=('Rule '+context.VERSION+' · Independently verified birth dates and permanent identifiers in '+
                        cfg['scheme']+' differ. No matching strong field. Report record '+str(ref)+'.')
                    if x.get('extra_name'):
                        rationale+=' '+x['extra_name']['reason']+' The exclusion is based on the verified identifiers.'
                    details=dict(version=context.VERSION,policy=cfg,customer_proof=env['proof']['event_id'],
                        provider_proof=v['event_id'],screen=env['screen'],research=env['search'],revision=k['review_revision'],
                        grade=x['grade'],by=analyst(),verified_by=[env['proof']['by'],v['by']])
                    status=svc.save_decision(cid,k['id'],'False Positive',rationale,
                        [env['proof']['source'],v['source'],f"{k['document_name']} · p. {k['attributes']['dob'][0]['page']}"],
                        expected_decision_id=None,expected_revision=k['review_revision'],_transaction=c,_automatic=details)
                    item.update(automatic=details,status=status)
                    waiting+=status=='Awaiting supervisor approval'
                    count+=1
            rows.append(item)
        payload=dict(trigger=reason,policy=cfg,version=context.VERSION,customer=p,records=rows,
                     screen=env['screen'],search=env['search'],blockers=env['reasons'],submitted=count,waiting=waiting,reopened=reopened)
        eid=event(svc,c,cid,'assessment',payload)
    return dict(checked=len(rows),reopened=reopened,automatic=count-waiting,awaiting=waiting,blockers=env['reasons'],event=eid)


def attest(svc,cid,data):
    if data.get('confirmed') is not True or not isinstance(data.get('source'),str) or not 8<=len(data['source'].strip())<=300:
        raise Invalid('Verify the original document and provide a specific source reference.')
    with svc.db.tx() as c:
        svc._require_open(cid)
        cfg=policy(svc.db)
        p=svc._profile(cid)
        if not cfg['scheme'] or cfg['scheme']!=data.get('scheme') or data.get('profile_key')!=fingerprint(p):
            raise Invalid('The profile or identifier scheme changed. Reload the case.')
        if not _identity(p) or not _date(p.get('dob')):
            raise Invalid('Verify one permanent national ID and a complete unambiguous date of birth.')
        v=dict(profile_key=fingerprint(p),scheme=cfg['scheme'],source=data['source'].strip())
        if data.get('document'):
            doc=svc._doc_row(cid,data['document'])
            proof=latest(svc,cid,'customer_verified')
            if proof.get('profile_key')!=v['profile_key'] or proof.get('scheme')!=cfg['scheme']:
                raise Invalid('Verify the customer identity first.')
            if data.get('sha256')!=doc['sha256'] or v['source'].casefold()==proof['source'].casefold():
                raise Invalid('Provide an independent official source for this exact report.')
            meta=crypto.decrypt_json(doc['data'])
            if meta.get('warnings') or meta.get('injection') or meta.get('ocr_pages'):
                raise Invalid('This report has extraction warnings or scanned pages. Review records individually.')
            previous=c.execute("SELECT data FROM identity_events WHERE case_id=? AND kind='report_verified' ORDER BY id DESC",(cid,)).fetchall()
            last=next((x for x in (crypto.decrypt_json(r['data']) for r in previous) if x['document']==doc['id']),None)
            verified=dict(**v,document=doc['id'],sha256=doc['sha256'],customer_proof=proof['event_id'])
            if last and last!=verified:
                for r in active_automatic(svc,cid):
                    if r['document_id']==doc['id']:
                        svc._require_new_review(c,cid,r['candidate_id'],'The report verification changed. Check this exclusion.')
            event(svc,c,cid,'report_verified',verified)
        else:
            old=latest(svc,cid,'customer_verified')
            if not old or any(old.get(k)!=value for k,value in v.items()):
                invalidate(svc,c,cid,'Authority or profile evidence changed. A fresh review is required.')
                event(svc,c,cid,'customer_verified',dict(**v,profile=p))
    return run(svc,cid,'Verified original evidence')


def history(svc,cid,kid):
    svc._cand_row(cid,kid)
    out=[]
    for r in svc.db.query("""SELECT * FROM identity_events WHERE case_id=? AND
        (kind='assessment' OR candidate_id=?) ORDER BY id DESC LIMIT 100""",(cid,kid)):
        data=crypto.decrypt_json(r['data'])
        if r['kind']=='assessment':
            record=next((k for k in data.pop('records') if k['id']==kid),None)
            if not record:
                continue
            data.pop('customer',None)
            data['record']=record
        out.append(dict(id=r['id'],at=r['created_at'],by=r['actor'],kind=r['kind'],data=data))
    svc.db.audit('identity.history_viewed',cid,dict(candidate_id=kid))
    return out



def overview(svc,case):
    from collections import Counter
    from .research.proactive import plan
    cid=case['id']
    cfg=policy(svc.db)
    p=case['profile']
    st=svc.db.get_setting('app',{}) or {}
    from .research.engine import DEFAULT_ENABLED
    queries=plan(p,{'research_sources':DEFAULT_ENABLED,**st})
    pk=fingerprint(p)
    local=next((x for x in case['runs'] if x['kind'] in ('local_sources','sanctions')),None)
    search=search_status(svc,cid,p)
    if search and not search.get('stale'):
        from .research.proactive import crosslinks
        by_id={f['id']:f for f in case['findings']}
        for item in search['items']:
            f=by_id.get(item['id'],{})
            item['links']=crosslinks(dict(title=item['title'],detail=f.get('extract','')),case['candidates'])
    state=svc.db.one("SELECT created_at,id FROM identity_events WHERE case_id=? AND kind='assessment' ORDER BY id DESC LIMIT 1",(cid,))
    token=fingerprint([p,queries]) if queries and not case['is_demo'] and not st.get('offline_mode') else None
    from .research.report import summary as report_summary
    return dict(report_search=report_summary(svc, case, st),
        counts=dict(Counter(k['resolution']['code'] for k in case['candidates'])),
        profile_key=pk,automatic=cfg['enabled'],scheme=cfg['scheme'],version=context.VERSION,grade=cfg['match_grade'],
        last_check=state['created_at'] if state else None,
        identity_verified=latest(svc,cid,'customer_verified').get('profile_key')==pk and latest(svc,cid,'customer_verified').get('scheme')==cfg['scheme'],
        local=dict(summary=local.get('summary'),complete=local.get('complete'),hits=len(local.get('results',[])),
                   stale=local.get('profile_key')!=pk) if local else None,
        search=search,search_token=token,ask=bool(token and cfg['prompt_search']),
        assets=svc.db.one('SELECT count(*) n FROM identity_assets WHERE case_id=?',(cid,))['n'])

