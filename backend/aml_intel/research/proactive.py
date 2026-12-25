"""Customer-first research. Minimise disclosure and retain the actual approved search plan."""
import re
from urllib.parse import urlsplit
from collections import defaultdict

from .. import resolution
from ..services import Invalid
from ..storage.db import now
from ..identity.normalize import normalize_name,split_aliases,VARIANT_GROUPS
from ..screening import sanctions
from . import engine

TEXT_SOURCES={'GDELT News','GDELT Adverse','GDELT Greek adverse','GNews (optional key)','NewsData.io (optional key)','Google via Serper (optional key)'}


def safe_term(value,profile):
    term=' '.join(str(value or '').split())
    if not 2<=len(term)<=90 or any(not (c.isalpha() or c in " .'-’" or re.match(r'[\u0300-\u036f\u064b-\u065f\u0900-\u0903\u093a-\u094f]',c)) for c in term):
        return ''
    if re.search(r'\b(?:passport|cnic|aadhaar|identification|ssn|iban|account|national id)\b',term,re.I):
        return ''
    flat=re.sub(r'\W','',term).casefold()
    numbers=[x.get('number','') for x in profile.get('id_numbers',[])]+[profile.get(k,'') for k in ('customer_ref','registration_number','lei')]
    if any(v and len(v)>=4 and v in flat for v in (re.sub(r'\W','',str(n)).casefold() for n in numbers)):
        return ''
    return term


def _search_name(value, profile, individual):
    """Handle 'Family, Given' without dropping any untrusted text from validation."""
    name = str(value or '')
    if individual and name.count(',') == 1:
        family, given = (part.strip() for part in name.split(','))
        if not family or not given or not safe_term(f'{family} {given}', profile):
            return ''
        name = f'{given} {family}'
    return safe_term(name, profile)


def candidate_terms(case,k):
    profile=case['profile']
    individual = case['subject_type'] == 'individual'
    name = _search_name(k['name'], profile, individual)
    if not name:
        raise Invalid('Review the listed name before searching. Remove document numbers and unrelated text.')
    aliases = [_search_name(v.get('value'), profile, individual) for v in k['attributes'].get('aliases', [])]
    return [v for v in engine.query_names(name,[a for a in aliases if a],individual)
            if safe_term(v,profile)]


def plan(profile,st):
    individual = profile.get('subject_type') == 'individual'
    root = _search_name(profile.get('full_name'), profile, individual)
    if not root:
        return {}
    aliases = [_search_name(v, profile, individual) for v in split_aliases(profile.get('aliases'))]
    if individual:
        first,*rest=root.split()
        group=next((group for group in VARIANT_GROUPS if first.casefold() in group),set())
        if group and rest:
            aliases+=[' '.join([w.title(),*rest]) for w in sorted(group) if w!=first.casefold()][:2]
    base=[v for v in dict.fromkeys(engine.query_names(root,[a for a in aliases if a],individual)) if safe_term(v,profile)][:3]
    if not base:
        return {}
    attrs=[*split_aliases(profile.get('nationalities')),profile.get('residence_country'),profile.get('occupation'),profile.get('jurisdiction')]
    terms=[safe_term(a,profile) for a in attrs]
    context=[root+' '+t for t in dict.fromkeys(terms) if t][:2]
    result={}
    for s in st.get('research_sources',[]):
        if s not in engine.CATALOGUE or (individual and s=='GLEIF') or (not individual and s in ('UK Parliament Members','Wikidata public roles','Wikidata linked public roles')):
            continue
        result[s]=([root]+context+base[1:])[:(2 if s.startswith('Google via') else 4)] if s in TEXT_SOURCES else base[:(2 if s.startswith('OpenSanctions') else 3)]
    return result


def preview(svc,cid,params,st):
    from ..disclosure import DOWNLOAD_ONLY,RESEARCH_HOSTS
    p=svc._profile(cid)
    plans=plan(p,st)
    if svc._case_row(cid)['is_demo'] or st.get('offline_mode') or not plans or params.get('token')!=resolution.fingerprint([p,plans]):
        raise Invalid('The profile or search settings changed, research is offline, or there are no safe queries. Reload the case.')
    items=[]
    for src,queries in plans.items():
        local=src in DOWNLOAD_ONLY
        if not local and src not in RESEARCH_HOSTS:
            raise Invalid('A research provider has no approved destination.')
        items.append(dict(destination=src,hosts=DOWNLOAD_ONLY[src] if local else RESEARCH_HOSTS[src],
                   personal=not local,purpose=engine.CATALOGUE[src][1],
                   data=[] if local else [dict(field='Search term',value=q) for q in queries]))
    return items,'Search terms may be combined with provider topic keywords. Identity numbers, birth dates, home addresses, parent names and files are excluded.'


def local(svc,cid,st):
    profile=svc._profile(cid)
    start=now()
    key=resolution.fingerprint(profile)
    try:
        res=sanctions.screen(svc.data_dir,profile,list(sanctions.LISTS),min(.85,float(st.get('threshold',.85))),offline=True)
    except Exception:
        res=dict(summary='Local lists could not be checked. Open Sanctions to review availability.',complete=False,results=[],sources={})
    res.update(profile_key=key)
    svc.save_run(cid,'local_sources','Complete' if res['complete'] else 'Incomplete',res,start)
    return dict(complete=res['complete'],hits=len(res['results']))


def crosslinks(lead,records):
    """Only produce review leads, never add evidence as a verified identity."""
    text=' '+normalize_name(str(lead.get('title',''))+' '+str(lead.get('detail','')))+' '
    links=[]
    for k in records:
        name=normalize_name(k['name'])
        variants=[name]
        if k['name'].count(',')==1:
            family,given=k['name'].split(',')
            variants.append(normalize_name(given+' '+family))
        if len(name)<5 or not any(' '+n+' ' in text for n in variants):
            continue
        hits=[]
        for field in ('place_of_birth','nationality','residence','occupation','associations'):
            for v in k['attributes'].get(field,[]):
                term=normalize_name(v['value'])
                if len(term)>=4 and ' '+term+' ' in text:
                    hits.append(field)
        for event in (k.get('resolution') or {}).get('timeline',[]):
            if event.get('quote') and event.get('date') and event['date'] in text:
                from ..identity.context import OFFICE
                role=OFFICE.search(event['quote'])
                if role and ' '+normalize_name(role[0])+' ' in text:
                    hits.append('dated position')
        if hits:
            links.append(dict(candidate_id=k['id'],seq=k['seq'],fields=list(set(hits))))
    return links


def execute(svc,cid,p,plans,st,job,start_id=None):
    key=resolution.fingerprint(p)
    if key!=resolution.fingerprint(svc._profile(cid)) or svc._case_row(cid)['status']=='Closed' or svc._case_row(cid)['is_demo']:
        raise Invalid('The case changed. Restart the customer search.')
    keys={s:svc.db.get_secret(s) for s in plans if engine.CATALOGUE[s][2]}
    batches=defaultdict(list)
    for s,q in plans.items():
        batches[tuple(q)].append(s)
    errors=[]
    statuses={}
    leads=[]
    for i,(queries,sources) in enumerate(batches.items()):
        if job.cancel.is_set() or svc.db.get_setting('app',{}).get('offline_mode') or resolution.fingerprint(svc._profile(cid))!=key:
            break
        job.update('Checking public sources',100*i/len(batches))
        try:
            result=engine.run(list(queries),p['subject_type']=='individual',sources,keys,job,job.cancel)
        except Exception:
            result=dict(statuses={},leads=[])
        errors.extend(result.get('errors') or [])
        for src in sources:
            raw=result['statuses'].get(src,{})
            statuses[src]=dict(status=raw.get('status','Unavailable'),results=raw.get('results',0))
        leads+=result['leads']
    complete=bool(plans) and not errors and len(statuses)==len(plans) and not job.cancel.is_set() and all(
        s['status'] in ('Completed','Completed — limited coverage','Completed - limited coverage') and (s.get('results')==0 or bool(leads)) for s in statuses.values())
    case=svc.get_case(cid)
    if key!=resolution.fingerprint(case['profile']) or case['status']=='Closed':
        raise Invalid('The original customer search is stale. Review the current profile.')
    items=[]
    seen=set()
    with svc.db.tx() as c:
        svc._require_open(cid)
        if resolution.fingerprint(svc._profile(cid))!=key:
            raise Invalid('Customer details changed. Start a new search.')
        for lead in leads:
            try:
                url=urlsplit(lead.get('url') or '')
                if url.scheme not in ('http','https') or not url.hostname or url.username or url.geturl() in seen:
                    continue
                finding=engine.lead_to_finding(lead,p['full_name'])
                fid,_=svc.add_finding(cid,finding,conn=c)
                seen.add(url.geturl())
                items.append(dict(id=fid,title=finding['title'],source=finding['source'],url=url.geturl(),links=crosslinks(lead,case['candidates'])))
            except (ValueError,KeyError,TypeError):
                complete=False
        if leads and not items:
            complete=False
        resolution.event(svc,c,cid,'public_result',dict(start_id=start_id,profile_key=key,queries=plans,sources=statuses,items=items,
                        leads=len(leads),complete=complete,cancelled=job.cancel.is_set()))
        if leads or not complete:
            resolution.invalidate(svc,c,cid,'A public search returned leads or incomplete coverage.')
        svc.touch(c,cid)
    resolution.run(svc,cid,'Public research completed')
    return dict(leads=len(items),complete=complete)

