"""Review and evidence endpoints. Authentication, CSRF and role checks are applied by app.guard."""
from fastapi import Body,HTTPException,Request
from starlette.formparsers import MultiPartParser,MultiPartException
from starlette.datastructures import UploadFile
from fastapi.responses import Response
from starlette.concurrency import run_in_threadpool

from .. import resolution
from ..identity import vault
from ..identity.document_read import MAX_BYTES
from ..research import proactive
from ..services import Invalid
from ..storage.db import analyst


def install(app,svc,jobs,disclosures,settings,current_role):
    def owner(request,cid):
        row=svc._case_row(cid)
        if current_role(request)=='Analyst' and (row['assignee'] or '').casefold()!=analyst().casefold():
            svc.db.audit('identity.access_denied',cid,{})
            raise HTTPException(403,'Only the assigned analyst or a reviewer can access identity evidence.')

    @app.get('/api/admin/resolution')
    def rules():
        return resolution.policy(svc.db)

    @app.put('/api/admin/resolution')
    def save_rules(payload:dict=Body(...)):
        return resolution.configure(svc,payload)

    @app.post('/api/admin/identity-retention')
    def retention(payload:dict=Body(...)):
        return vault.purge(svc,payload.get('confirm') is True)

    @app.get('/api/cases/{cid}/identity')
    def assets(request:Request,cid:int):
        owner(request,cid)
        return vault.show(svc,cid)

    @app.post('/api/cases/{cid}/identity')
    async def upload(request:Request,cid:int):
        # Authorise before parsing. Bound all parts together and avoid disk spooling.
        owner(request,cid)
        svc._require_open(cid)
        if not request.headers.get('content-type','').lower().startswith('multipart/form-data'):
            raise Invalid('Choose a supported identity file.')
        limit=MAX_BYTES+32768
        async def bounded():
            seen=0
            async for block in request.stream():
                seen+=len(block)
                if seen>limit:
                    raise MultiPartException('File too large')
                yield block
        class MemoryForm(MultiPartParser):
            spool_max_size=limit+1
            max_file_size=limit+1
        try:
            form=await MemoryForm(request.headers,bounded(),max_files=1,max_fields=4).parse()
        except (MultiPartException,ValueError,TypeError):
            raise Invalid('Upload one supported file at a time, up to 12 MB.')
        try:
            file=form.get('file')
            kind=form.get('kind')
            language=form.get('language','eng')
            source=form.get('source','')
            kid=form.get('candidate_id','')
            if (not isinstance(file,UploadFile) or not all(isinstance(v,str) for v in (kind,language,source,kid))
                    or (kid and (not kid.isdecimal() or len(kid)>18))):
                raise Invalid('Check the file, document type and record number.')
            raw=await file.read(MAX_BYTES+1)
        finally:
            await form.close()
        return await run_in_threadpool(vault.add,svc,cid,raw,kind,language,source,int(kid) if kid else None)

    @app.get('/api/cases/{cid}/identity/{aid}/file')
    def original(request:Request,cid:int,aid:int):
        owner(request,cid)
        raw,mime=vault.file(svc,cid,aid)
        return Response(raw,media_type=mime,headers={'Cache-Control':'no-store','Content-Disposition':'inline',
            'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"})

    @app.post('/api/cases/{cid}/identity/apply')
    def use_identity(request:Request,cid:int,payload:dict=Body(...)):
        owner(request,cid)
        result=vault.apply(svc,cid,payload)
        proactive.local(svc,cid,settings())
        return result

    @app.post('/api/cases/{cid}/resolution/verify')
    def attest(request:Request,cid:int,payload:dict=Body(...)):
        if current_role(request) not in ('Admin','Reviewer'):
            raise HTTPException(403,'A reviewer must verify these original sources.')
        return resolution.attest(svc,cid,payload)

    @app.post('/api/cases/{cid}/resolution/run')
    def run(request:Request,cid:int):
        owner(request,cid)
        svc._require_open(cid)
        proactive.local(svc,cid,settings())
        return resolution.run(svc,cid,'Officer requested fresh comparison')

    @app.get('/api/cases/{cid}/candidates/{kid}/resolution')
    def trail(request:Request,cid:int,kid:int):
        owner(request,cid)
        return resolution.history(svc,cid,kid)

    @app.post('/api/cases/{cid}/candidates/{kid}/reopen')
    def reopen(request:Request,cid:int,kid:int,payload:dict=Body(...)):
        owner(request,cid)
        note=str(payload.get('reason') or '').strip()
        if not 10<=len(note)<=2000:
            raise Invalid('Document why this decision needs another review.')
        with svc.db.tx() as c:
            svc._require_open(cid)
            svc._cand_row(cid,kid)
            latest=c.execute('SELECT * FROM decisions WHERE case_id=? AND candidate_id=? ORDER BY id DESC LIMIT 1',(cid,kid)).fetchone()
            if not latest or latest['id']!=payload.get('decision_id') or latest['decision']=='Pending Review':
                raise Invalid('The decision changed. Refresh the case.')
            svc._require_new_review(c,cid,kid,note)
            svc.touch(c,cid)
            resolution.event(svc,c,cid,'override',dict(decision=latest['id'],reason=note),kid)
        return svc.get_candidate(cid,kid)

    @app.post('/api/cases/{cid}/report-research')
    def report_research(request:Request,cid:int,payload:dict=Body(...)):
        from ..research import report
        owner(request,cid)
        params = dict(token=payload.get('token'))
        with svc.db.tx() as c:
            svc._require_open(cid)
            plan = report.checked_plan(svc, cid, params, settings())
            disclosures.consume(payload.get('disclosure_id'), 'report_research', cid, params, svc.db, conn=c)
            start = resolution.event(svc, c, cid, 'report_search_started',
                dict(snapshot=plan['snapshot'], queries=plan['batch'], provider=report.PROVIDER))
            resolution.invalidate(svc,c,cid,'Report research started. Check the source results before closure.')
        return jobs.submit('report_research',lambda job:report.execute(svc,cid,plan,start,job),
                           cid,'Check report names on Google').as_dict()

    @app.post('/api/cases/{cid}/customer-research')
    def customer_research(request:Request,cid:int,payload:dict=Body(...)):
        owner(request,cid)
        svc._require_open(cid)
        params=dict(token=payload.get('token'))
        st=settings()
        p=svc._profile(cid)
        plans=proactive.plan(p,st)
        proactive.preview(svc,cid,params,st)
        if params['token']!=resolution.fingerprint([p,plans]):
            raise Invalid('The customer changed. Review the new search terms.')
        disclosures.consume(payload.get('disclosure_id'),'customer_research',cid,params,svc.db)
        with svc.db.tx() as c:
            start_id=resolution.event(svc,c,cid,'public_started',dict(queries=plans,profile_key=resolution.fingerprint(p)))
            resolution.invalidate(svc,c,cid,'A new public search is pending.')
        return jobs.submit('customer_research',lambda job:proactive.execute(svc,cid,p,plans,st,job,start_id),
                           cid,'Customer public sources').as_dict()

