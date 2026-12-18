"""Shared source and identity explanations across export formats."""
from ..security import crypto


def assessment_lines(k):
    x=k.get('resolution')
    if not x:
        return []
    out=[f"{x['label']} | Agreement {x['grade']}/4 | {x['version']}",
         x['explanation'], "Next action — "+str(x['next'] or 'Review source')]
    if x['flags']:
        out.append("Sensitive role or list indicator. Verify the subject and any family relationship.")
    for row in x['comparisons']:
        out.append(f"{row['label']} — customer {row['customer'] or 'unknown'} | listed {row['listed'] or 'unknown'} | {row['why']}")
    for event in x['timeline']:
        source=f"p. {event['page']}" if event.get('page') else event['basis']
        out.append(f"{event['date']} | Customer age {event['age']} | {event['description']} | {source} {event['quote']}")
    for key,vals in x['context'].items():
        if key in ('father_name','mother_name','event_date','parent_unspecified'):
            continue
        for v in vals:
            source=f"p. {v['page']}" if v.get('page') else v['source']
            out.append(f"{key.replace('_',' ').capitalize()} — {v['value']} ({source})")
    for v in k['attributes'].get('urls',[]):
        url=v.get('value','')
        if url.startswith(('https://','http://')):
            out.append("Report reference, verify at source — "+url)
    auto=(k.get('decision') or {}).get('automatic')
    if auto:
        cfg=auto['policy']
        out.append(f"Automated rule {auto['version']} | {cfg['scheme']} | Minimum {cfg['min_conflicts']} conflicts, {cfg['year_gap']} years apart | Verification events {auto['customer_proof']} and {auto['provider_proof']} | List run {auto['screen']}")
    return list(dict.fromkeys(out))


def case_checks(case):
    out=['Agreement is an evidence grade. A name alone scores 1, corroboration 2, one strong identifier 3 and multiple strong identifiers 4.']
    run=next((r for r in case['runs'] if r['kind'] in ('local_sources','sanctions')),None)
    view=case['resolution']
    if run:
        status='Profile changed' if view['local']['stale'] else 'Completed' if run.get('complete') else 'Incomplete'
        out.append(f"Latest list check | {run.get('finished_at','')} | {status} | {run.get('summary','')}")
        for src,meta in run.get('sources',{}).items():
            out.append(f"{src} | {meta.get('status','Unknown')}")
        for hit in run.get('results',[]):
            out.append('Official list lead, verify identity | '+' | '.join(str(hit[k]) for k in ('source','list','name','program','url','list_page') if hit.get(k)))
    search=view.get('search') or {}
    if not search:
        out.append('No completed customer web search recorded.')
    else:
        status='Recheck required' if search.get('stale') else 'Queries completed, limited coverage' if search['complete'] else 'Incomplete'
        out.append(f"Public search | {search['at']} | {status}")
        for src,q in search['queries'].items():
            out.append(f"{src} | {search['sources'].get(src,{}).get('status','Not checked')} | {', '.join(q)}")
        for item in search['items']:
            links=', '.join('#'+str(l['seq']) for l in item['links'])
            out.append(f"Search lead, verify original | {item['source']} | {item['title']} | {item['url']}"+(' | Related records '+links if links else ''))
    for f in case['findings']:
        if not f.get('candidate_id') and not any(i.get('id')==f.get('id') for i in search.get('items',[])):
            out.append(' | '.join(str(f[k]) for k in ('verification','source','title','url') if f.get(k)))
    return out


def assisted_reviews(svc,cid,records):
    from ..resolution import fingerprint
    key=fingerprint(svc._profile(cid))
    revisions={x['id']:x['review_revision'] for x in records}
    items={}
    for row in svc.db.query("SELECT candidate_id,created_at,data FROM identity_events WHERE case_id=? AND kind='ai_review' ORDER BY id DESC",(cid,)):
        kid=row['candidate_id']
        if kid not in revisions or kid in items:
            continue
        saved=crypto.decrypt_json(row['data'])
        if (saved.get('revision')==revisions[kid] and saved.get('customer')==key and
                saved.get('findings')==fingerprint(svc.list_findings(cid,kid))):
            items[kid]=dict(at=row['created_at'],**saved['review'])
    return items

def assisted_lines(ai):
    evidence=ai.get('evidence_ids',{})
    out=['AI review, verify original sources | '+ai['at']+' | '+ai['model'],ai['scoring']['summary']]
    data=ai['result']
    for label,group in [('Observation','points'),('Difference','contradictions')]:
        for claim in data[group]:
            refs=[]
            for key in claim['citations']:
                ref=evidence.get(key,[])
                refs.append(' '.join(str(v) for v in ref if v is not None))
            out.append(claim.get('kind',label).capitalize()+' — '+claim['statement']+(' | '+', '.join(refs) if refs else ''))
    out.extend('Verify — '+str(step) for step in data['verification_steps'])
    out.append('Uncertainty — '+data['uncertainty'])
    return out
