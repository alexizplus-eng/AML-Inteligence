"""Deduplicated report searches. Snippets are leads and never identity decisions."""
import hashlib
import re
from datetime import datetime, timezone

from . import engine, google_optional, open_web, proactive
from .. import resolution
from ..identity.context import RELATIVE
from ..services import Invalid

PROVIDER = 'Google via Serper (optional key)'
BATCH = 8


def _snapshot(svc, cid):
    # A report edit, merge, addition, or profile change invalidates the search.
    rows = svc.db.query("SELECT id,data FROM candidates WHERE case_id=? AND state='active' ORDER BY id", (cid,))
    return resolution.fingerprint([cid, svc._profile(cid),
        [(r['id'], hashlib.sha256(r['data']).hexdigest()) for r in rows]])


def _recent(event):
    return bool(event) and 0 <= (datetime.now(timezone.utc) - datetime.fromisoformat(event['at'])).total_seconds() < 86400


def _key(svc):
    try:
        return svc.db.get_secret(PROVIDER)
    except ValueError:
        # A missing or unreadable optional key must not block local screening.
        return None


def blocks_exclusion(svc, cid):
    start = resolution.latest(svc, cid, 'report_search_started')
    if not start:
        return False
    result = resolution.latest(svc, cid, 'report_search_result')
    return (result.get('start') != start['event_id'] or not result.get('complete') or
            bool(result.get('leads')) or not _recent(result) or result['snapshot'] != _snapshot(svc, cid))


def _queries(case):
    profile = case['profile']
    individual = profile.get('subject_type') == 'individual'
    terms = {}
    skipped = 0
    ordered = sorted(case['candidates'], key=lambda k: (-k['resolution']['grade'], k['seq']))
    for k in ordered:
        if not k['document_id'] or k['review']['complete']:
            continue
        name = proactive._search_name(k['name'], profile, individual)
        if (not name or (individual and len(name.split()) < 2) or k['triage'].get('check_boundary')
                or RELATIVE.search(name) or re.search(r'\b(?:father|mother|parent|spouse|address|born|dob)\b',name,re.I)
                or any(doc.get('injection') for doc in case['documents'] if doc['id']==k['document_id'])):
            skipped += 1
            continue
        # The report can never supply arbitrary query operators, document data or the search topic.
        q = open_web.quoted(name)
        for text in (q, q + ' (sanctions OR corruption OR parliament OR minister)'):
            terms.setdefault(text.casefold(), dict(query=text, name=name, ids=[]))['ids'].append(k['id'])
    return list(terms.values()), skipped


def _plan(svc, case, st):
    cid = case['id']
    started = resolution.latest(svc,cid,'report_search_started')
    last = resolution.latest(svc,cid,'report_search_result')
    snapshot = _snapshot(svc,cid)
    rows, skipped = _queries(case)
    fresh = _recent(last) and last['snapshot']==snapshot
    done = last['done'] if fresh else []
    remaining = [row for row in rows if row['query'] not in done]
    batch = remaining[:BATCH]
    reason = ''
    if case['status']=='Closed' or case['is_demo']:
        reason = 'Online checks are disabled for closed and demonstration cases.'
    elif st.get('offline_mode'):
        reason = 'Offline mode is on. Only local evidence was checked.'
    elif not rows:
        reason = 'No eligible report names. Check the original report and any extraction warnings.'
    elif PROVIDER not in st.get('research_sources',engine.DEFAULT_ENABLED) or not _key(svc):
        reason = 'Enable Google via Serper and add its key under API management.'
    elif not batch:
        reason = 'All eligible queries were checked in the last 24 hours.'
    token = resolution.fingerprint([snapshot, batch, started.get('event_id'), last.get('event_id')])
    return dict(token=None if reason else token, reason=reason, snapshot=snapshot, batch=batch,
                count=len(rows), pending=len(remaining), skipped=skipped, done=done,
                leads=last['leads'] if fresh else [], stale=bool(last and not fresh),
                checked_at=last.get('at'), interrupted=bool(started and last.get('start')!=started['event_id']),
                error=last.get('error') if fresh else None)


def summary(svc, case, st):
    if not case['candidates']:
        return {}
    p = _plan(svc,case,st)
    linked = {}
    findings = {f['id']:f for f in case['findings']}
    for lead in p['leads']:
        item = findings.get(lead['id'])
        if item:
            for kid in lead['linked']:
                linked.setdefault(kid,[]).append(dict(title=item['title'],url=item['url'],id=item['id']))
    for k in case['candidates']:
        if k['id'] in linked:
            x = k['resolution']
            x['focus']['links'] = linked[k['id']]
            if not k['review']['complete']:
                x['focus']['bucket']='review'
    return {**{k:p[k] for k in ('token','count','pending','skipped','reason','stale','checked_at','error','interrupted')},
            'batch_size':len(p['batch']), 'leads':len(p['leads']), 'linked':len(linked)}


def checked_plan(svc,cid,params,st):
    p = _plan(svc,svc.get_case(cid),st)
    if not p['token'] or params.get('token') != p['token']:
        raise Invalid(p['reason'] or 'The report or search changed. Refresh and review the names again.')
    return p


def preview(svc,cid,params,st):
    p = checked_plan(svc,cid,params,st)
    return [dict(destination=PROVIDER, hosts=['google.serper.dev'], personal=True,
                 purpose='Look for publicly reported information about listed names.',
                 data=[dict(field='Google query',value=v['query']) for v in p['batch']])], (
        'Only the queries shown will be sent. Serper may charge per query. Check the names before sending. '
        'No identity files, numbers, dates of birth or family fields are included.')


def _permitted(svc, cid, plan, start):
    case = svc._case_row(cid)
    st = svc.db.get_setting('app',{}) or {}
    return (case['status']!='Closed' and not case['is_demo'] and not st.get('offline_mode')
            and PROVIDER in st.get('research_sources',engine.DEFAULT_ENABLED)
            and resolution.latest(svc,cid,'report_search_started').get('event_id')==start
            and _snapshot(svc,cid)==plan['snapshot'])


def execute(svc,cid,plan,start,job):
    done = list(plan['done'])
    seen = {v['id']:set(v['linked']) for v in plan['leads']}
    records = {k['id']:k for k in svc.list_candidates(cid)}
    error = ''
    collected = []
    for i, row in enumerate(plan['batch']):
        if job.cancel.is_set() or not _permitted(svc,cid,plan,start):
            error='Search interrupted. Check the remaining names.'
            break
        key = _key(svc)
        if not key:
            error='Google is unavailable. Check the Serper key.'
            break
        job.update(f"Checking Google query {i+1} of {len(plan['batch'])}", 100*i/len(plan['batch']))
        try:
            hits = google_optional.search(row['query'],key)
        except (ValueError,OSError,TypeError,AttributeError):
            error='Google did not return a usable response. Check the connection, key and quota.'
            break
        done.append(row['query'])
        for hit in hits:
            if not open_web.valid_url(hit.get('url')) or not hit.get('title'):
                error='Some results were unreadable. Review the search manually.'
                continue
            # Matching a name does not bind a web article to a record. Require more context.
            candidates=[records[i] for i in row['ids'] if i in records]
            links = proactive.crosslinks(hit,candidates)
            collected.append((engine.lead_to_finding(hit,row['name']), [v['candidate_id'] for v in links]))
    with svc.db.tx() as c:
        if not _permitted(svc,cid,plan,start):
            raise Invalid('The case or settings changed. Run a fresh search.')
        for finding, linked in collected:
            fid,_ = svc.add_finding(cid,finding,conn=c)
            seen.setdefault(fid,set()).update(linked)
        complete = not error and not job.cancel.is_set() and not plan['skipped'] and len(done)==plan['count']
        resolution.event(svc,c,cid,'report_search_result',
            dict(snapshot=plan['snapshot'], start=start, done=done, complete=complete, error=error,
                 skipped=plan['skipped'],leads=[dict(id=k,linked=sorted(v)) for k,v in seen.items()]))
        svc.touch(c,cid)
    return dict(leads=len(seen), complete=complete, error=error, checked=len(done))
