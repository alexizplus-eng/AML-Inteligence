"""FastAPI application: local-only JSON API + bundled web UI.

Security model (single analyst workstation):
* Binds to 127.0.0.1 only; requests with an unexpected Host header are rejected (DNS-rebinding protection).
* Every API call must present a per-launch random session token (sent by the bundled UI), so other local
  programs and web pages cannot drive the API.
* Strict security headers and a Content-Security-Policy on every response.
"""
import io
import os
import json
import threading
import time
import platform
import re
import secrets
import sqlite3
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from fastapi import Body, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response

from .. import branding, bulk, config, scheduler
from ..disclosure import Disclosures
from ..storage.db import CURRENT_ACTOR, CURRENT_IP, secret_from_env
from ..webauth import RANK, Accounts, AuthError, DISABLED_IN_WEB, required_role
from ..ai import assistant, orchestrator
from ..demo import generate as demo
from ..ingestion import ocr, reader
from ..jobs import JobManager
from ..news.service import NewsError, NewsScheduler, NewsService
from ..fatf import IMPORT_MAX_BYTES as F_IMPORT_MAX, FatfError, FatfMonitor
from starlette.concurrency import run_in_threadpool
from ..reports import builder, ubo_report
from ..ubo import UboService
from ..demo import ubo_demo
from ..research import engine as research
from ..screening import sanctions
from ..security import crypto
from ..services import CASE_STATUSES, DECISIONS, VERIFICATION, Invalid, NotFound, Services
from ..storage.db import analyst, now

DEFAULT_SETTINGS = dict(theme='light', threshold=0.85, ocr_enabled=True, ocr_lang='eng', offline_mode=False,
                        research_sources=research.DEFAULT_ENABLED, research_consent_remember=False, monitoring_on_start=False,
                        retention_days_closed=0, default_review_days=365, logo=None, auto_official_logo=True,
                        target_days=None,   # the team's internal target for working a new case (days); None = no target
                        baseline_minutes=None,   # your own measured average before the application, for comparison (entered by you)
                        simple_mode=True)   # focused menu: only the everyday case and updates work; other features are hidden


def prune_stale_assets(web):
    """Delete interface files left over from earlier versions (index.html names the current ones). Only files inside the
    application's own web/assets folder whose names follow the build pattern are touched."""
    import re as _re
    try:
        html = (web / 'index.html').read_text(encoding='utf-8')
        current = set(_re.findall(r'assets/([\w.-]+)', html))
        if not current:
            return []
        removed = []
        for f in (web / 'assets').glob('index-*'):
            if f.name not in current and _re.fullmatch(r'index-[\w-]{6,}\.(js|css)', f.name):
                f.unlink()
                removed.append(f.name)
        return removed
    except OSError:
        return []


def _env_bool(name, default):
    v = os.environ.get(name)
    return default if v is None or v.strip() == '' else v.strip().lower() in ('1', 'true', 'yes', 'on')


def create_app(data_dir=None, token=None, allowed_hosts=None, on_shutdown=None, fetch_logo=True, start_scheduler=False, news_fetcher=None,
               mode=None, desktop_windows=None):
    """mode='desktop' (default): one analyst on this computer, per-launch token. mode='web': accounts, roles, MFA and sessions."""
    mode = (mode or os.environ.get('AML_MODE') or 'desktop').strip().lower()
    if mode not in ('desktop', 'web'):
        raise ValueError('AML_MODE must be desktop or web')
    web_mode = mode == 'web'
    data_dir = Path(data_dir or config.data_dir())
    svc = Services(data_dir)
    ubo = svc.ubo = UboService(svc)          # UBO Check (separate from company screening)
    jobs = JobManager()
    token = token or secrets.token_urlsafe(32)
    app = FastAPI(title='AML Intelligence API', version=config.VERSION, docs_url=None, redoc_url=None, openapi_url=None)
    app.state.svc, app.state.jobs, app.state.token = svc, jobs, token
    news = NewsService(svc.db, data_dir, fetcher=news_fetcher)
    app.state.news = news
    fatf = FatfMonitor(svc.db, fetcher=news_fetcher, news=news)
    app.state.fatf = fatf
    web = config.resource_dir() / 'web'
    prune_stale_assets(web)
    accounts = Accounts(svc.db, idle_minutes=int(os.environ.get('AML_SESSION_MINUTES') or 30), max_hours=int(os.environ.get('AML_SESSION_MAX_HOURS') or 12))
    disclosures = Disclosures()
    CH_KEY = 'Companies House (free key)'
    app.state.accounts, app.state.mode = accounts, mode
    require_mfa = _env_bool('AML_REQUIRE_MFA', False)
    trusted_proxies = {x.strip() for x in (os.environ.get('AML_TRUSTED_PROXIES') or '').split(',') if x.strip()}
    cookie_name = 'aml_session'
    if web_mode and allowed_hosts is None:
        allowed_hosts = {h.strip().lower() for h in (os.environ.get('AML_ALLOWED_HOSTS') or 'localhost,127.0.0.1').split(',') if h.strip()}
    PUBLIC = {'/api/health', '/api/auth/status', '/api/auth/login'}
    SELF_SERVICE = {'/api/auth/logout', '/api/auth/password', '/api/auth/mfa/begin', '/api/auth/mfa/confirm', '/api/auth/mfa/disable'}

    def client_ip(request):
        ip = request.client.host if request.client else None
        if ip in trusted_proxies:
            hops = [h.strip() for h in (request.headers.get('x-forwarded-for') or '').split(',') if h.strip()]
            for h in reversed(hops):              # right-most address not added by one of our own proxies
                if h not in trusted_proxies:
                    return h[:64]
        return ip

    def is_https(request):
        if request.url.scheme == 'https':
            return True
        return (request.client and request.client.host in trusted_proxies and
                (request.headers.get('x-forwarded-proto') or '').split(',')[0].strip().lower() == 'https')

    def secure_headers(resp, https=False):
        resp.headers['X-Content-Type-Options'] = 'nosniff'
        resp.headers['X-Frame-Options'] = 'SAMEORIGIN'
        resp.headers['Referrer-Policy'] = 'no-referrer'
        resp.headers['Cache-Control'] = 'no-store'
        if 'content-security-policy' not in resp.headers:   # a route may set a stricter, page-specific policy
            resp.headers['Content-Security-Policy'] = ("default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
                                                       "script-src 'self'; connect-src 'self'; frame-src 'self' blob:; object-src 'self' blob:; frame-ancestors 'self'")
        if https:
            resp.headers['Strict-Transport-Security'] = 'max-age=31536000'
        return resp

    def deny(msg, status, code=None):
        return JSONResponse({'detail': msg, **({'code': code} if code else {})}, status_code=status)

    def disclosed(action, cid, params, payload, legacy_consent=False):
        """Web version: every external request needs a confirmed disclosure. Desktop: the older explicit consent still works."""
        if payload.get('disclosure_id'):
            disclosures.consume(payload['disclosure_id'], action, cid, params, svc.db)
            return
        if not web_mode and legacy_consent and payload.get('consent') is True:
            return
        raise Invalid('Review what will be sent and confirm first.')

    def settings():
        s = dict(DEFAULT_SETTINGS)
        s.update(svc.db.get_setting('app', {}) or {})
        return s

    @app.middleware('http')
    async def guard(request: Request, call_next):
        host = (request.headers.get('host') or '').split(':')[0].lower()
        if allowed_hosts is not None and host not in allowed_hosts:
            return deny('Host not allowed', 403)
        path = request.url.path
        if not web_mode:
            if path.startswith('/api/') and path != '/api/health':
                supplied = request.headers.get('x-aml-token') or request.query_params.get('t')
                if not supplied or not secrets.compare_digest(supplied, token):
                    return deny('Missing or invalid session token', 401)
            return secure_headers(await call_next(request))
        https = is_https(request)
        if not https and host not in ('localhost', '127.0.0.1'):
            return deny('HTTPS is required. Open the https:// address of this server.', 403)
        ip = client_ip(request)
        CURRENT_IP.set(ip)
        CURRENT_ACTOR.set(None)
        if path.startswith('/api/') and path not in PUBLIC:
            sess = accounts.session(request.cookies.get(cookie_name), ip)
            if not sess:
                return secure_headers(deny('Your session has ended — sign in again.', 401, 'login_required'), https)
            u = sess['user']
            CURRENT_ACTOR.set(u['username'])
            request.state.user, request.state.session = u, sess
            if request.method not in ('GET', 'HEAD', 'OPTIONS'):
                supplied = request.headers.get('x-aml-csrf') or ''
                if not secrets.compare_digest(supplied, sess['csrf']):
                    return secure_headers(deny('Security check failed — reload the page.', 403, 'csrf'), https)
            if path not in SELF_SERVICE and u['must_change_pw']:
                return secure_headers(deny('Change your temporary password first.', 403, 'password_change_required'), https)
            if path not in SELF_SERVICE and require_mfa and not u['mfa_enabled']:
                return secure_headers(deny('Set up two-factor authentication first.', 403, 'mfa_setup_required'), https)
            if any(m == request.method and re.match(rx, path) for m, rx in DISABLED_IN_WEB):
                return secure_headers(deny('Not available in the web version.', 403), https)
            need = required_role(request.method, path)
            if RANK[u['role']] < RANK[need]:
                svc.db.audit('auth.denied', None, {'path': path, 'method': request.method, 'role': u['role'], 'needed': need})
                return secure_headers(deny(f'This needs the {need} role.', 403, 'forbidden'), https)
        return secure_headers(await call_next(request), https)

    @app.exception_handler(AuthError)
    async def auth_error(_, e):
        return JSONResponse({'detail': str(e), **({'code': e.code} if e.code else {})}, status_code=e.status)

    # ------------------------------------------------------------- sign-in, users (web version)
    def set_cookie(resp, request, value, max_age=None):
        resp.set_cookie(cookie_name, value, max_age=max_age, httponly=True, samesite='strict', secure=is_https(request), path='/')

    @app.get('/api/auth/status')
    def auth_status(request: Request):
        if not web_mode:
            return dict(mode='desktop', user=dict(username=analyst(), role='Admin', display_name=''),
                        csrf='', idle_minutes=0)
        sess = accounts.session(request.cookies.get(cookie_name), client_ip(request))
        if not sess:
            return dict(mode='web', user=None, first_run=accounts.count() == 0, require_mfa=require_mfa)
        return dict(mode='web', **accounts.status(sess['user'], sess['csrf'], require_mfa))

    @app.post('/api/auth/login')
    def auth_login(request: Request, payload: dict = Body(...)):
        if not web_mode:
            raise Invalid('Sign-in is used only in the web version.')
        tok, st = accounts.login(payload.get('username'), payload.get('password'), payload.get('code'), client_ip(request),
                                 request.headers.get('user-agent'), require_mfa)
        resp = JSONResponse(dict(mode='web', **st))
        set_cookie(resp, request, tok)
        return resp

    @app.post('/api/auth/logout')
    def auth_logout(request: Request):
        accounts.logout(request.cookies.get(cookie_name))
        svc.db.audit('auth.logout', None, {})
        resp = JSONResponse({'ok': True})
        resp.delete_cookie(cookie_name, path='/')
        return resp

    def me(request):
        u = getattr(request.state, 'user', None)
        if not u:
            raise Invalid('Only for signed-in web users.')
        return u

    @app.post('/api/auth/password')
    def auth_password(request: Request, payload: dict = Body(...)):
        accounts.change_password(me(request)['id'], payload.get('old'), payload.get('new'))
        return {'ok': True}

    @app.post('/api/auth/mfa/begin')
    def auth_mfa_begin(request: Request):
        return accounts.mfa_begin(me(request)['id'])

    @app.post('/api/auth/mfa/confirm')
    def auth_mfa_confirm(request: Request, payload: dict = Body(...)):
        accounts.mfa_confirm(me(request)['id'], payload.get('code'))
        return {'ok': True}

    @app.post('/api/auth/mfa/disable')
    def auth_mfa_disable(request: Request, payload: dict = Body(...)):
        accounts.mfa_disable(me(request)['id'], payload.get('password'), require_mfa)
        return {'ok': True}

    @app.get('/api/admin/users')
    def admin_users():
        return dict(users=accounts.list_users(), sessions=accounts.active_sessions(), require_mfa=require_mfa,
                    idle_minutes=accounts.idle, max_hours=accounts.max_hours)

    @app.post('/api/admin/users')
    def admin_create_user(request: Request, payload: dict = Body(...)):
        return accounts.create_user(payload.get('username'), payload.get('role'), payload.get('password'), payload.get('display_name'),
                                    actor=me(request)['username'])

    @app.patch('/api/admin/users/{uid}')
    def admin_update_user(uid: int, request: Request, payload: dict = Body(...)):
        if uid == me(request)['id'] and (payload.get('active') is False or (payload.get('role') and payload.get('role') != 'Admin')):
            raise Invalid('You cannot remove your own Admin access or deactivate yourself.')
        return accounts.update_user(uid, me(request)['username'], role=payload.get('role'), active=payload.get('active'),
                                    display_name=payload.get('display_name'), reset_password=payload.get('reset_password'),
                                    reset_mfa=bool(payload.get('reset_mfa')), unlock=bool(payload.get('unlock')))

    # ------------------------------------------------------------- disclosure before external requests
    @app.post('/api/disclosure/preview')
    def disclosure_preview(payload: dict = Body(...)):
        return disclosures.preview(payload.get('action'), svc, payload.get('case_id'), payload.get('params') or {}, settings())

    @app.exception_handler(Invalid)
    async def invalid(_, e):
        return JSONResponse({'detail': str(e)}, status_code=400)

    @app.exception_handler(NewsError)
    async def news_invalid(_, e):
        return JSONResponse({'detail': str(e)}, status_code=400)

    @app.exception_handler(FatfError)
    async def fatf_invalid(_, e):
        return JSONResponse({'detail': str(e)}, status_code=400)

    @app.exception_handler(reader.PdfError)
    async def pdf_invalid(_, e):
        return JSONResponse({'detail': str(e)}, status_code=400)

    @app.exception_handler(NotFound)
    async def notfound(_, e):
        return JSONResponse({'detail': str(e)}, status_code=404)

    @app.exception_handler(orchestrator.AIDisabled)
    async def ai_disabled(_, e):
        return JSONResponse({'detail': str(e)}, status_code=409)

    @app.exception_handler(orchestrator.AIRejected)
    async def ai_rejected(_, e):
        return JSONResponse({'detail': str(e)}, status_code=400)

    @app.get('/api/assistant')
    def assistant_state():
        return assistant.status(svc.db)

    @app.post('/api/assistant')
    def ask_assistant(payload: dict = Body(...)):
        text = assistant.question(payload.get('question'))
        disclosed('assistant', None, dict(question=text), payload)
        return assistant.answer(svc.db, text)

    # ------------------------------------------------------------- regulatory news & team inbox (Phase 1)
    def news_on():
        if not news.settings()['enabled']:
            raise Invalid('Regulatory news is switched off in the source catalogue settings.')

    # ---------------------------------------------------------------- FATF Monitoring
    @app.get('/api/fatf/overview')
    def fatf_overview():
        return fatf.overview()

    @app.get('/api/fatf/methodology')
    def fatf_methodology():
        from .. import fatf as F
        return dict(F.METHODOLOGY, factors={k: dict(label=v['label'], values=list(v['values']) if v['values'] else None, min=v.get('min'),
                                                       max=v.get('max'), help=v['help']) for k, v in F.FACTORS.items()},
                    stale_days=F.STALE_DAYS, factor_stale_days=F.FACTOR_STALE_DAYS)

    @app.get('/api/fatf/countries')
    def fatf_countries(listing: str = None):
        if listing and listing not in ('grey', 'black', 'removed', 'not_listed', 'unknown'):
            raise Invalid('Unknown listing.')
        return fatf.countries_view(listing)

    @app.get('/api/fatf/countries/{code}')
    def fatf_country(code: str):
        return fatf.country(code)

    @app.put('/api/fatf/countries/{code}/factors')
    def fatf_factor(code: str, payload: dict = Body(...)):
        return fatf.set_factor(code, payload.get('factor'), payload.get('value', ''), payload.get('source'), payload.get('as_of'),
                               payload.get('reason'), analyst())

    @app.delete('/api/fatf/countries/{code}/factors/{factor}')
    def fatf_factor_delete(code: str, factor: str):
        return fatf.remove_factor(code, factor, analyst())

    @app.get('/api/fatf/changes')
    def fatf_changes():
        return fatf.changes()

    @app.get('/api/fatf/publications')
    def fatf_publications():
        return fatf.publications()

    @app.get('/api/fatf/summary')
    def fatf_summary(day: str = None):
        try:
            return dict(fatf.summary(day), text=fatf.summary_text(day))
        except ValueError:
            raise Invalid('Use a date in the form YYYY-MM-DD.') from None

    def ratings_folder():
        return svc.db.get_setting('fatf_ratings_folder', None) or str(Path.home() / 'Downloads')

    @app.get('/api/fatf/ratings')
    def fatf_ratings():
        return dict(current=fatf.ratings.view(), history=fatf.ratings.history(), folder=ratings_folder(),
                    folder_watched=(mode == 'desktop'),
                    source='https://www.fatf-gafi.org/en/publications/Mutualevaluations/Assessment-ratings.html')

    @app.post('/api/fatf/ratings/import')
    async def fatf_ratings_import(file: UploadFile = File(...)):
        from ..fatf_ratings import MAX_BYTES, RatingsError
        data = await file.read(MAX_BYTES + 1)
        try:
            return await run_in_threadpool(fatf.ratings.import_bytes, data, file.filename or 'file.xlsx', 'upload', analyst())
        except RatingsError as e:
            raise Invalid(str(e)) from None

    @app.post('/api/fatf/ratings/scan')
    def fatf_ratings_scan():
        return dict(results=fatf.ratings.scan_folder(ratings_folder(), actor=analyst()), folder=ratings_folder())

    @app.put('/api/fatf/ratings/folder')
    def fatf_ratings_folder(payload: dict = Body(...)):
        folder = str(payload.get('folder') or '').strip()
        if folder and not Path(folder).expanduser().is_dir():
            raise Invalid('That folder does not exist on this computer.')
        svc.db.set_setting('fatf_ratings_folder', folder or None)
        svc.db.audit('fatf.ratings_folder', None, dict(default=not folder))
        return dict(folder=ratings_folder())

    @app.post('/api/fatf/import')
    async def fatf_import(files: list[UploadFile] = File(...)):
        got = []
        for f in files[:4]:
            data = await f.read(F_IMPORT_MAX + 1)
            got.append(((f.filename or 'file')[:200], data))
        return await run_in_threadpool(fatf.import_saved, got, analyst())

    @app.post('/api/fatf/publications/import')
    async def fatf_publication_import(file: UploadFile = File(...)):
        data = await file.read(F_IMPORT_MAX + 1)
        return await run_in_threadpool(news.import_file, file.filename or 'file', data, 'fatf', '', '', '', 'new')

    @app.post('/api/fatf/check')
    def fatf_check():
        if settings()['offline_mode']:
            raise Invalid('Offline mode is on — FATF cannot be checked (Application Settings).')

        def work(job):
            job.update('Reading the FATF statements…', 10)
            r = fatf.check(actor=analyst())
            job.update('Checking FATF publications…', 70)
            pubs_blocked = False
            if not r.get('blocked'):
                for sid in ('fatf_publications', 'fatf_jurisdictions'):
                    try:
                        if news.settings()['enabled']:
                            news.refresh(sid, actor=analyst())
                    except Exception as e:  # noqa: BLE001 — shown in the source catalogue; the daily summary says it was not checked
                        if 'browser check' in str(e):
                            pubs_blocked = True
                        else:
                            r.setdefault('errors', []).append(f'Publications ({sid}): {str(e)[:300]}')
            if r['status'] != 'ok':
                raise Invalid(r['errors'][0] if r.get('errors') else 'FATF check failed.')
            if r.get('blocked'):
                r.setdefault('notes', []).append('fatf-gafi.org blocks automated access, so FATF guidance and reports cannot be collected '
                                                 'automatically; the lists were updated from FinCEN’s report of the FATF decisions.')
            if pubs_blocked:
                r.setdefault('notes', []).append('The FATF publications page answered with a browser check — import saved publication pages instead.')
            return r
        return jobs.submit('fatf', work, None, 'FATF check').as_dict()

    @app.get('/api/news/overview')
    def news_overview():
        return news.overview()

    @app.put('/api/news/settings')
    def news_settings(payload: dict = Body(...)):
        return news.set_settings(enabled=payload.get('enabled'), auto_refresh=payload.get('auto_refresh'))

    @app.put('/api/news/sources/{sid}')
    def news_source_update(sid: str, payload: dict = Body(...)):
        return news.update_source(sid, payload.get('enabled'), payload.get('interval_minutes'))

    @app.post('/api/news/sources/{sid}/refresh')
    def news_source_refresh(sid: str):
        news_on()
        if settings()['offline_mode']:
            raise Invalid('Offline mode is on — sources cannot be checked (Application Settings).')
        news._src_row(sid)

        def work(job):
            job.source(sid, 'Running')
            try:
                r = news.refresh(sid, progress=lambda m, p: job.update(m, p))
                job.source(sid, 'Completed', f"{r['new']} new · {r['amended']} amended · {r['historical']} historical · {r['unchanged']} unchanged")
                return r
            except Exception as e:
                job.source(sid, 'Failed', str(e)[:300])
                raise
        return jobs.submit('news', work, None, f'Check {sid}').as_dict()

    @app.get('/api/news/items')
    def news_items(view: str = 'new', source: str = None, date_from: str = None, date_to: str = None, priority: str = None,
                   entity: str = None, owner: str = None, q: str = None, authority: str = None, doc_type: str = None, tag: str = None,
                   watch: str = None, scope: str = None, jurisdiction: str = None, category: str = None):
        return dict(items=news.list_items(view, source, date_from, date_to, priority, entity, owner, q, authority=authority, doc_type=doc_type,
                                          tag=tag, watch=watch, scope=scope, jurisdiction=jurisdiction, category=category), counts=news.counts(scope),
                    authority_counts=news.authority_counts(view), entity_summary=news.entity_summary())

    @app.get('/api/news/custom')
    def news_custom():
        return news.custom_view()

    @app.post('/api/news/custom')
    def news_custom_add(payload: dict = Body(...)):
        try:
            return news.add_custom(payload)
        except NewsError as e:
            raise Invalid(str(e))

    @app.delete('/api/news/custom/{item_id}')
    def news_custom_remove(item_id: str):
        try:
            return news.remove_custom(item_id)
        except NewsError as e:
            raise Invalid(str(e))

    @app.post('/api/news/import')
    async def news_import(file: UploadFile = File(...), authority: str = Form(''), url: str = Form(''), title: str = Form(''),
                          published: str = Form(''), mode: str = Form('auto')):
        news_on()
        data = await file.read(25_000_001)
        return news.import_file(file.filename or 'file', data, authority or None, url, title, published, mode)

    @app.post('/api/news/import/scan')
    def news_import_scan():
        news_on()
        return dict(news.scan_drop_folder(), drop_folder=news.drop_info())

    @app.post('/api/news/import/open-folder')
    def news_import_open(payload: dict = Body(default={})):
        info = news.drop_info()
        target = info['folders'].get(payload.get('authority') or '', info['path'])
        if sys.platform == 'win32' and not web_mode:
            os.startfile(target)       # noqa: S606 — opens the application's own import folder in Explorer on this computer
            return dict(opened=True, path=target)
        return dict(opened=False, path=target)

    @app.get('/api/news/coverage')
    def news_coverage():
        return news.coverage()

    @app.put('/api/news/rules')
    def news_rules(payload: dict = Body(...)):
        return news.set_rules(payload.get('rules', []))

    @app.post('/api/news/rules/reset')
    def news_rules_reset():
        return news.reset_rules()

    @app.post('/api/news/rules/apply')
    def news_rules_apply():
        return news.apply_rules()

    @app.put('/api/news/watchlists')
    def news_watchlists(payload: dict = Body(...)):
        return news.set_watchlists(payload.get('watchlists', []))

    @app.get('/api/news/items/{iid}')
    def news_item(iid: int, version: int = None):
        return news.get_item(iid, version)

    @app.post('/api/news/items/{iid}/read')
    def news_read(iid: int, payload: dict = Body(default={})):
        if payload.get('unread'):
            return news.mark_unread(iid)
        return news.mark_read(iid, payload.get('version'))

    @app.post('/api/news/read-all')
    def news_read_all():
        return news.mark_all_read()

    @app.post('/api/news/items/{iid}/evidence')
    async def news_evidence(iid: int, note: str = Form(''), url: str = Form(''), file: UploadFile = File(None)):
        data = name = None
        if file is not None and file.filename:
            data = await file.read(25_000_001)
            name = file.filename
        return news.add_evidence(iid, note, url, name, data)

    @app.get('/api/news/items/{iid}/evidence/{eid}')
    def news_evidence_file(iid: int, eid: int):
        name, data = news.evidence_file(iid, eid)
        svc.db.audit('news.evidence_downloaded', None, {'item': iid, 'evidence': eid})
        safe = ''.join(ch for ch in name if ch.isalnum() or ch in ' ._-')[:120] or 'evidence.bin'
        return Response(data, media_type='application/octet-stream', headers={'Content-Disposition': f'attachment; filename="{safe}"'})

    @app.post('/api/news/items/{iid}/{action}')
    def news_action(iid: int, action: str, payload: dict = Body(default={})):
        p = payload
        acts = {
            'start-review': lambda: news.start_review(iid),
            'assign': lambda: news.assign(iid, p.get('owner'), p.get('due'), p.get('reason', '')),
            'comment': lambda: news.comment(iid, p.get('text')),
            'priority': lambda: news.set_priority(iid, p.get('priority'), p.get('reason')),
            'entity': lambda: news.set_entity(iid, p.get('entity', ''), p.get('applicability', 'Unconfirmed'), p.get('reason', ''),
                                              p.get('supervisor'), p.get('pin')),
            'propose-closure': lambda: news.propose_closure(iid, p.get('outcome'), p.get('reason')),
            'review': lambda: news.review(iid, p.get('supervisor'), p.get('pin'), p.get('outcome'), p.get('comment', '')),
            'reopen': lambda: news.reopen(iid, p.get('reason')),
        }
        if action not in acts:
            raise HTTPException(404)
        return acts[action]()

    @app.put('/api/news/entities')
    def news_entities(payload: dict = Body(...)):
        return news.set_entities(payload.get('entities', []))

    @app.put('/api/news/team')
    def news_team(payload: dict = Body(...)):
        return news.set_team(payload.get('members', []))

    # ------------------------------------------------------------- meta
    if desktop_windows is not None and not web_mode:
        from starlette.responses import StreamingResponse

        @app.get('/api/desktop/window')
        async def desktop_window(request: Request):
            return StreamingResponse(desktop_windows.stream(request),media_type='text/plain',
                                     headers={'Cache-Control':'no-store','X-Accel-Buffering':'no'})

    @app.get('/api/health')
    def health():
        return {'ok': True, 'version': config.VERSION}

    @app.get('/api/meta')
    def meta():
        return dict(version=config.VERSION, app=config.APP_NAME, subtitle=config.SUBTITLE, organisation=config.ORGANISATION,
                    signature=config.SIGNATURE, decisions=DECISIONS, case_statuses=CASE_STATUSES, verification=VERIFICATION,
                    settings=dict(settings(), logo=bool(branding.logo_path(data_dir))), ocr=ocr.status(), encryption=crypto.method(), data_dir=str(data_dir),
                      demo_loaded=bool(svc.db.one('SELECT 1 FROM cases WHERE is_demo=1 LIMIT 1')), ai=dict(enabled=orchestrator.settings_view(svc.db)['enabled']),
                    four_eyes=svc.four_eyes(), can_quit=on_shutdown is not None and not web_mode, mode=mode,
                    desktop_presence=desktop_windows is not None and not web_mode,
                    secrets_from_env={k: secret_from_env(k) for k in ('openai', CH_KEY, *[n for n, v in research.CATALOGUE.items() if v[2]])})

    # ------------------------------------------------------------- dashboard / cases
    @app.get('/api/dashboard')
    def dashboard():
        d = svc.dashboard()
        d['lists'] = sanctions.status(data_dir)
        d['api'] = svc.db.get_setting('source_health', {}) or {}
        d['jobs'] = jobs.active()
        return d

    from ..research import proactive
    from .. import resolution
    @app.get('/api/cases')
    def cases(q: str = '', status: str = '', include_demo: bool = True):
        return svc.list_cases(include_demo=include_demo, q=q or None, status=status or None)

    @app.post('/api/cases')
    def create_case(payload: dict = Body(...)):
        result = svc.create_case(payload.get('profile') or {}, allow_duplicate=bool(payload.get('allow_duplicate')),
                               review_days=int(payload.get('review_days') or settings()['default_review_days']),
                               target_days=settings().get('target_days'), risk_level=payload.get('risk_level') or None,
                               request_id=payload.get('request_id'))

        if result.get('id') and not result.get('already_saved'):
            cid=result['id']
            try:
                result['local']=proactive.local(svc,cid,settings())
                summary=svc.get_case(cid)['resolution']
                result['search_token']=summary['search_token'] if summary['ask'] else None
            except Exception:
                # The case was committed. A subsequent check failure must not look like a failed save.
                result['check_warning']='Initial checks did not finish. Choose Recheck case in Case overview.'
                svc.db.audit('case.initial_checks_incomplete',cid,{})
        return result

    # ------------------------------------------------------------- team work: my work, assignment, risk level
    def current_role(request):
        u = getattr(request.state, 'user', None)
        return u['role'] if u else 'Admin'          # desktop: one person does everything

    @app.get('/api/work')
    def my_work(request: Request):
        from .. import workqueue
        return workqueue.build(svc, news=news, ubo=ubo, reviewer=RANK[current_role(request)] >= RANK['Reviewer'])

    @app.get('/api/team/case-index')
    def case_index():
        return [dict(id=c['id'], ref=c['ref'], name=c['profile']['full_name'], owner=c.get('assignee'),
                     status=c['status'], demo=c['is_demo']) for c in svc.list_cases()]

    @app.get('/api/team')
    def team_members():
        names = {}
        if web_mode:
            for u in accounts.list_users():          # the username is what the audit trail and decisions record
                if u.get('active', True):
                    names[u['username']] = u['role']
        for m in news.team():
            names.setdefault(m['name'], m.get('role'))
        return [dict(name=n, role=r) for n, r in names.items()]

    @app.patch('/api/cases/{cid}/work')
    def case_work(cid: int, payload: dict = Body(...)):
        svc.set_case_work(cid, assignee=payload['assignee'] if 'assignee' in payload else ...,
                          expected_assignee=payload.get('expected_assignee', ...),
                          target_date=payload['target_date'] if 'target_date' in payload else ...)
        return svc.get_case(cid)

    @app.put('/api/cases/{cid}/risk')
    def case_risk(cid: int, payload: dict = Body(...)):
        svc.set_risk_level(cid, payload.get('risk_level') or None, payload.get('reason', ''))
        return dict(svc.get_case(cid), risk_history=svc.risk_history(cid))

    @app.get('/api/cases/{cid}/risk')
    def case_risk_history(cid: int):
        return svc.risk_history(cid)

    # ------------------------------------------------------------- case summary, time to decision, report formats
    @app.get('/api/cases/{cid}/summary')
    def case_summary(cid: int):
        from .. import casesummary
        s = casesummary.build(svc, cid)
        svc.db.audit('case.summary_viewed', cid, {})
        return dict(s, text=casesummary.to_text(s))

    @app.get('/api/cases/{cid}/summary.pdf')
    def case_summary_pdf(cid: int):
        from .. import casesummary
        s = casesummary.build(svc, cid)
        svc.db.audit('case.summary_exported', cid, {'format': 'pdf'})
        return Response(casesummary.to_pdf(s), media_type='application/pdf',
                        headers={'Content-Disposition': f'attachment; filename="Case_summary_{s["case"]["ref"]}.pdf"'})

    @app.get('/api/metrics/time')
    def time_to_decision():
        from .. import casesummary
        return casesummary.time_metrics(svc, baseline=settings().get('baseline_minutes'))

    @app.get('/api/report-formats')
    def report_formats():
        return svc.report_formats_view()

    @app.put('/api/report-formats')
    def set_report_format(payload: dict = Body(...)):
        return svc.set_report_format(payload.get('name'), bool(payload.get('enabled')))

    # ------------------------------------------------------------- cleared hits
    @app.post('/api/cases/{cid}/candidates/{kid}/reuse-clearance')
    def reuse_clearance(cid: int, kid: int, payload: dict = Body(...)):
        k = svc.reuse_clearance(cid, kid, int(payload.get('clearance_id') or 0))
        k['decision_check'] = []
        return k

    @app.get('/api/cases/{cid}/birth-evidence')
    def date_sheet(cid: int):
        return Response(svc.date_sheet(cid), media_type='text/csv',
                        headers={'Content-Disposition': 'attachment; filename="AML_birth_evidence.csv"', 'Cache-Control':'no-store'})

    @app.post('/api/cases/{cid}/birth-evidence')
    def compare_dates(cid: int, payload: dict = Body(...)):
        return svc.compare_dates(cid, payload)

    @app.post('/api/cases/{cid}/group-review')
    def review_group(cid: int, payload: dict = Body(...)):
        return svc.review_group(cid, payload)

    @app.post('/api/cases/{cid}/reuse-clearances')
    def reuse_clearances(cid: int):
        return svc.reuse_all_clearances(cid)

    @app.post('/api/clearances/{clid}/revoke')
    def revoke_clearance(clid: int, payload: dict = Body(...)):
        return svc.clearances.revoke(clid, payload.get('reason', ''))

    # ------------------------------------------------------------- customer register (KYC records from the back office)
    @app.get('/api/register')
    def register_summary():
        return svc.register.summary()

    @app.post('/api/register/import')
    async def register_import(file: UploadFile = File(...)):
        from ..register import RegisterError
        data = await file.read(10 * 1024 * 1024 + 1)
        try:
            return svc.register.import_file(file.filename, data)
        except RegisterError as e:
            raise Invalid(str(e))

    @app.get('/api/register/lookup')
    def register_lookup(account: str = ''):
        return svc.register.lookup(account)

    @app.delete('/api/register')
    def register_clear():
        return svc.register.clear()

    from . import identity
    identity.install(app,svc,jobs,disclosures,settings,current_role)

    @app.get('/api/cases/{cid}')
    def get_case(cid: int):
        return svc.get_case(cid)

    @app.put('/api/cases/{cid}/profile')
    def update_profile(cid: int, payload: dict = Body(...)):
        svc.update_profile(cid,payload)
        proactive.local(svc,cid,settings())
        return svc.get_case(cid)

    @app.patch('/api/cases/{cid}')
    def patch_case(cid: int, payload: dict = Body(...)):
        svc.set_case_meta(cid, payload.get('status'), payload.get('review_due') if 'review_due' in payload else None, payload.get('closure_note'))
        return svc.get_case(cid)

    @app.delete('/api/cases/{cid}')
    def delete_case(cid: int, confirm: str = ''):
        ref = svc.get_case(cid)['ref']
        if confirm != ref:
            raise Invalid('Type the case reference to confirm deletion.')
        svc.delete_case(cid)
        return {'deleted': ref}

    @app.get('/api/cases/{cid}/audit')
    def case_audit(cid: int):
        return svc.audit_log(cid)

    # ------------------------------------------------------------- documents
    @app.post('/api/cases/{cid}/documents')
    async def upload(cid: int, files: list[UploadFile] = File(...), ocr_enabled: bool = Form(True), ocr_lang: str = Form('eng')):
        svc.get_case(cid)
        payloads = []
        for f in files:
            data = await f.read(config.MAX_PDF_BYTES + 1)
            reader.validate_bytes(data)
            payloads.append((f.filename, data))

        def work(job):
            out = []
            for i, (name, data) in enumerate(payloads):
                if job.cancel.is_set():
                    job.source(name, 'Cancelled')
                    continue
                job.source(name, 'Running')
                try:
                    r = svc.add_document(cid, name, data, ocr_enabled, ocr_lang,
                                         progress=lambda m, p, i=i: job.update(f'{name}: {m}', (i + p / 100) * 100 / len(payloads)))
                    job.source(name, 'Completed', f"{r['candidates']} candidate(s), {len(r['warnings'])} warning(s)")
                    out.append(dict(file=name, **r))
                except Exception as e:
                    job.source(name, 'Failed', str(e)[:300])
                    out.append(dict(file=name, error=str(e)[:300]))
            return out
        return jobs.submit('import', work, cid, f'Import {len(payloads)} report(s)').as_dict()

    @app.post('/api/reports/preview')
    async def preview_reports(files: list[UploadFile] = File(...)):
        """Read provider reports (not stored) and propose the customer profile they were screened with."""
        payloads = []
        for f in files[:10]:
            payloads.append((f.filename, await f.read(config.MAX_PDF_BYTES + 1)))
        import asyncio
        return await asyncio.get_running_loop().run_in_executor(None, svc.preview_reports, payloads)

    @app.post('/api/cases/{cid}/documents/{did}/apply-customer')
    def apply_customer(cid: int, did: int):
        return {'added': svc.apply_report_customer(cid, did), 'case': svc.get_case(cid)}

    @app.get('/api/cases/{cid}/documents/{did}/file')
    def doc_file(cid: int, did: int):
        data, meta_ = svc.document_bytes(cid, did)
        return Response(data, media_type='application/pdf', headers={'Content-Disposition': f'inline; filename="{meta_["filename"]}"'})

    @app.get('/api/cases/{cid}/documents/{did}/pages')
    def doc_pages(cid: int, did: int):
        return svc.document_pages(cid, did)

    @app.get('/api/cases/{cid}/documents/{did}/pages/{page}.png')
    def page_png(cid: int, did: int, page: int):
        data, _ = svc.document_bytes(cid, did)
        return Response(reader.render_page_png(data, page), media_type='image/png', headers={'Cache-Control': 'private, max-age=600'})

    @app.get('/api/cases/{cid}/documents/{did}/pages/{page}/highlight')
    def highlight(cid: int, did: int, page: int, text: str = ''):
        data, _ = svc.document_bytes(cid, did)
        try:
            return reader.find_boxes(data, page, text)
        except Exception:
            return []

    # ------------------------------------------------------------- candidates
    @app.get('/api/cases/{cid}/candidates')
    def candidates(cid: int, include_superseded: bool = False):
        return svc.list_candidates(cid, include_superseded)

    @app.get('/api/cases/{cid}/candidates/{kid}')
    def candidate(cid: int, kid: int):
        return svc.get_candidate(cid, kid)

    @app.post('/api/cases/{cid}/candidates')
    def manual_candidate(cid: int, payload: dict = Body(...)):
        return svc.add_manual_candidate(cid, payload.get('name', ''), payload.get('attributes') or {}, payload.get('page'), payload.get('document_id'))

    @app.patch('/api/cases/{cid}/candidates/{kid}/attributes')
    def edit_attr(cid: int, kid: int, payload: dict = Body(...)):
        return svc.edit_attribute(cid, kid, payload['key'], payload.get('index'), payload.get('value', ''), payload.get('reason', ''))

    @app.post('/api/cases/{cid}/candidates/{kid}/split')
    def split(cid: int, kid: int, payload: dict = Body(...)):
        return svc.split_candidate(cid, kid, int(payload['at_line']))

    @app.post('/api/cases/{cid}/candidates/merge')
    def merge(cid: int, payload: dict = Body(...)):
        return svc.merge_candidates(cid, payload.get('ids') or [])

    @app.put('/api/cases/{cid}/candidates/{kid}/draft')
    def draft(cid: int, kid: int, payload: dict = Body(...)):
        return svc.save_draft(cid, kid, payload)

    @app.post('/api/cases/{cid}/candidates/{kid}/decisions')
    def decide(cid: int, kid: int, payload: dict = Body(...)):
        k = svc.save_decision(cid, kid, payload.get('decision'), payload.get('rationale'), payload.get('references'), payload.get('follow_up', ''),
                              factors=payload.get('factors'), expected_decision_id=payload.get('expected_decision_id', ...),
                              expected_revision=payload.get('expected_revision'))
        if payload.get('apply_to_linked') and payload.get('decision') != 'Positive Match':
            for link in k.get('links', []):
                svc.save_decision(cid, link['id'], payload.get('decision'),
                                  f"Same listed subject as candidate #{k['seq']} ({link['reason']}). {payload.get('rationale')}",
                                  payload.get('references'), payload.get('follow_up', ''))
            k = svc.get_candidate(cid, kid)
        k['decision_check'] = svc.decision_check(payload.get('decision'), k)
        return k

    @app.post('/api/cases/{cid}/candidates/{kid}/source-ages')
    def source_ages(cid: int, kid: int, payload: dict = Body(...)):
        disclosed('source_ages', cid, dict(candidate_id=kid), payload, legacy_consent=True)
        if settings()['offline_mode']:
            raise Invalid('Offline mode is on — source articles cannot be opened (Settings).')
        loop_result = svc.check_source_ages(cid, kid)
        return loop_result

    @app.get('/api/cases/{cid}/candidates/{kid}/draft-comment')
    def draft_comment(cid: int, kid: int):
        c = svc.get_case(cid)
        k = svc.get_candidate(cid, kid)
        return {'text': orchestrator.draft_comment(c['profile'], k, svc.list_findings(cid, kid)),
                'label': 'Deterministic draft built only from recorded evidence — edit before saving.'}

    @app.post('/api/cases/{cid}/candidates/{kid}/ai-review')
    def ai_review(cid: int, kid: int, payload: dict = Body(default={})):
        if settings()['offline_mode']:
            raise Invalid('Offline mode is on. The local review tools remain available.')
        cfg=orchestrator.settings_view(svc.db)
        if not cfg['enabled'] or not cfg['authorised']:
            raise orchestrator.AIDisabled('Enable and authorise AI in Settings before requesting a review.')
        preview=disclosures.consume(payload.get('disclosure_id'),'ai_review',cid,dict(candidate_id=kid),svc.db)
        c = svc.get_case(cid)
        k = svc.get_candidate(cid, kid)
        findings=svc.list_findings(cid,kid)
        try:
            r = orchestrator.review(svc.db,c['profile'],k,findings,approved=preview['items'][0])
        except orchestrator.AIRejected as e:
            svc.db.audit('ai.rejected', cid, {'candidate_id': kid})
            raise Invalid('AI response rejected by validation: ' + str(e))
        with svc.db.tx() as conn:
            resolution.event(svc,conn,cid,'ai_review',dict(review=r,revision=k['review_revision'],
                             findings=resolution.fingerprint(findings),
                             customer=resolution.fingerprint(c['profile'])),kid)
            resolution.invalidate(svc,conn,cid,'AI evidence review requested. Verify its citations before deciding.',kid)
        svc.db.audit('ai.review', cid, {'candidate_id': kid, 'model': r['model'], 'cost_usd': r['cost_usd']})
        return r

    # ------------------------------------------------------------- sanctions
    @app.get('/api/lists')
    def lists():
        return sanctions.status(data_dir)

    @app.post('/api/lists/{key}/refresh')
    def refresh_list(key: str):
        if key not in sanctions.LISTS:
            raise NotFound('Unknown list')

        def work(job):
            job.source(key, 'Downloading')
            _, m, _ = sanctions.load(data_dir, key, refresh=True)
            if m.get('refresh_error'):
                raise RuntimeError(m['refresh_error'])
            job.source(key, 'Completed', f"{m['count']} records")
            svc.db.audit('list.refreshed', None, {'list': key, 'sha256': m['sha256'], 'count': m['count']})
            return m
        return jobs.submit('list', work, None, f'Refresh {key}').as_dict()

    @app.post('/api/lists/{key}/import')
    async def import_list(key: str, file: UploadFile = File(...)):
        if key not in sanctions.LISTS:
            raise NotFound('Unknown list')
        raw = await file.read(60 * 1024 * 1024 + 1)
        try:
            m = sanctions.store(data_dir, key, raw, file.filename, 'Manual XML import — origin and freshness not independently verified')
        except Exception as e:
            raise Invalid(f'Import rejected: {str(e)[:300]}')
        svc.db.audit('list.imported', None, {'list': key, 'sha256': m['sha256'], 'count': m['count']})
        return m

    @app.post('/api/cases/{cid}/sanctions')
    def run_sanctions(cid: int, payload: dict = Body(default={})):
        case = svc.get_case(cid)
        st = settings()
        srcs = [s for s in (payload.get('sources') or list(sanctions.LISTS)) if s in sanctions.LISTS]
        if web_mode or payload.get('disclosure_id'):
            disclosed('sanctions', cid, dict(sources=payload.get('sources') or None), payload)
        if case['is_demo']:
            srcs.append('DEMO')
        threshold = float(payload.get('threshold') or st['threshold'])

        def work(job):
            started = now()
            for s in srcs:
                job.source(s, 'Queued')
            res = sanctions.screen(data_dir, case['profile'], srcs, threshold, refresh=bool(payload.get('refresh')), offline=st['offline_mode'],
                                   progress=lambda k, status, p: (job.source(k, status), p is not None and job.update(f'Checking {k}', p)), cancel=job.cancel,
                                   simulated_list=demo.demo_list_entries() if case['is_demo'] else None)
            for k, v in res['sources'].items():
                job.source(k, v['status'], v.get('message'), hits=v.get('hits', 0))
            res['profile_key']=resolution.fingerprint(case['profile'])
            res['run_id'] = svc.save_run(cid, 'sanctions', 'Complete' if res['complete'] else 'Incomplete', res, started)
            if svc._case_row(cid)['status']!='Closed':
                resolution.run(svc,cid,'Official list check completed')
            return dict(run_id=res['run_id'], summary=res['summary'], hits=len(res['results']), complete=res['complete'])
        return jobs.submit('sanctions', work, cid, 'Sanctions screening').as_dict()

    @app.post('/api/cases/{cid}/sanctions/{run_id}/promote')
    def promote_hit(cid: int, run_id: int, payload: dict = Body(...)):
        """Add a sanctions-list hit to the investigation as a candidate (so it is reviewed in the Match Center)."""
        run = next((r for r in svc.list_runs(cid, 'sanctions') if r['id'] == run_id), None)
        if not run:
            raise NotFound('Screening run not found')
        hit = next((h for h in run['results'] if h['source'] == payload.get('source') and h['uid'] == payload.get('uid')), None)
        if not hit:
            raise NotFound('Hit not found in this run')
        k = svc.add_manual_candidate(cid, hit['name'])
        attrs = hit['attributes']
        for key, vals in attrs.items():
            if key == 'name':
                continue
            for v in vals:
                svc.edit_attribute(cid, k['id'], key, None, v['value'], f"{hit['source_label']} record {hit['uid']}")
        svc.edit_attribute(cid, k['id'], 'reference_id', None, f"{hit['source']}:{hit['uid']}", 'Official list record identifier')
        svc.edit_attribute(cid, k['id'], 'urls', None, hit['search_url'], 'Official list search / source page')
        return svc.get_candidate(cid, k['id'])

    # ------------------------------------------------------------- research
    @app.get('/api/research/catalogue')
    def catalogue():
        st = settings()
        keys = {k: bool(svc.db.get_secret(k)) for k, v in research.CATALOGUE.items() if v[2]}
        return dict(sources=[dict(name=k, category=v[0], description=v[1], requires_key=v[2], paid_possible=v[3], enabled=k in st['research_sources'],
                                  has_key=keys.get(k)) for k, v in research.CATALOGUE.items()],
                    health=svc.db.get_setting('source_health', {}) or {})

    @app.get('/api/research/links')
    def links(name: str):
        from ..research.proactive import safe_term
        safe=safe_term(name,{})
        return research.manual_links(safe) if safe else []

    @app.post('/api/cases/{cid}/research')
    def run_research(cid: int, payload: dict = Body(...)):
        disclosed('research', cid, dict(candidate_ids=payload.get('candidate_ids'), sources=payload.get('sources') or None), payload, legacy_consent=True)
        case = svc.get_case(cid)
        st = settings()
        if st['offline_mode']:
            raise Invalid('Offline mode is on — external research is disabled (Settings).')
        enabled = [s for s in (payload.get('sources') or st['research_sources']) if s in research.CATALOGUE]
        keys = {k: svc.db.get_secret(k) for k, v in research.CATALOGUE.items() if v[2]}
        targets = [k for k in case['candidates'] if k['id'] in (payload.get('candidate_ids') or [])]
        if not targets:
            raise Invalid('Select at least one candidate.')
        svc.db.audit('research.consent', cid, {'candidate_ids': [k['id'] for k in targets], 'sources': enabled,
                                               'data_sent': 'candidate names only'})

        def work(job):
            summary = []
            for i, k in enumerate(targets):
                if job.cancel.is_set():
                    break
                job.update(f'Researching candidate #{k["seq"]}', 100 * i / len(targets))
                from ..research.proactive import candidate_terms
                qnames = candidate_terms(case,k)
                started = now()
                res = research.run(qnames, case['subject_type'] == 'individual', enabled, keys, job, job.cancel)
                added = 0
                for lead in res['leads']:
                    try:
                        svc.add_finding(cid, research.lead_to_finding(lead, k['name']), candidate_id=k['id'])
                        added += 1
                    except Invalid:
                        pass
                svc.save_run(cid, 'research', 'Cancelled' if job.cancel.is_set() else 'Complete', dict(candidate_id=k['id'], candidate_name=k['name'],
                             names=qnames, statuses=res['statuses'], errors=res['errors'], lead_count=len(res['leads'])), started)
                summary.append(dict(candidate_id=k['id'], leads=len(res['leads']), recorded=added, errors=len(res['errors'])))
            return summary
        return jobs.submit('research', work, cid, 'Public-source research').as_dict()

    @app.post('/api/research/health')
    def source_health(payload: dict = Body(default={})):
        """Check connectivity using a neutral public test term (no customer data)."""
        names = payload.get('sources') or [s for s in settings()['research_sources']]
        keys = {k: svc.db.get_secret(k) for k, v in research.CATALOGUE.items() if v[2]}

        def work(job):
            health = svc.db.get_setting('source_health', {}) or {}
            for s in names:
                if job.cancel.is_set():
                    break
                job.source(s, 'Checking')
                res = research.run(['United Nations'], s not in ('GLEIF',), [s], keys, None, job.cancel)
                st = res['statuses'].get(s, {}).get('status', 'Unknown')
                err = next((e['error'] for e in res['errors'] if e['source'] == s), '')
                health[s] = dict(status='OK' if st.startswith('Completed') else st, error=err[:200], checked_at=now())
                job.source(s, health[s]['status'], err[:200])
            svc.db.set_setting('source_health', health)
            return health
        return jobs.submit('health', work, None, 'Source health check').as_dict()

    @app.post('/api/cases/{cid}/findings')
    def add_finding(cid: int, payload: dict = Body(...)):
        data = dict(payload)
        data.setdefault('source', 'Analyst (manual)')
        data.setdefault('provenance', [dict(source='Analyst (manual)', retrieved_at=now())])
        fid = svc.add_finding(cid, data, payload.get('candidate_id'))
        return {'id': fid}

    @app.patch('/api/cases/{cid}/findings/{fid}')
    def update_finding(cid: int, fid: int, payload: dict = Body(...)):
        svc.update_finding(cid, fid, payload.get('verification'), payload.get('analyst_comment'), payload.get('legal_stage'),
                           payload['candidate_id'] if 'candidate_id' in payload else -1)
        return {'ok': True}

    # ------------------------------------------------------------- tasks
    @app.post('/api/cases/{cid}/tasks')
    def add_task(cid: int, payload: dict = Body(...)):
        return {'id': svc.add_task(cid, payload.get('title', ''), payload.get('due'))}

    @app.patch('/api/cases/{cid}/tasks/{tid}')
    def set_task(cid: int, tid: int, payload: dict = Body(...)):
        svc.set_task(cid, tid, payload.get('done'))
        return {'ok': True}

    @app.get('/api/tasks')
    def all_tasks():
        refs = {c['id']: c['ref'] for c in svc.list_cases()}
        return [dict(t, case_ref=refs.get(t['case_id'])) for t in svc.list_tasks()]

    # ------------------------------------------------------------- reports
    @app.get('/api/cases/{cid}/report')
    def report(cid: int, format: str = 'html', detailed: bool = True, candidates: str = '', scope: str = 'all'):
        if format not in builder.RENDERERS:
            raise Invalid('Unknown format')
        ids = [int(x) for x in candidates.split(',') if x.strip().isdigit()] or None
        if candidates and not ids:
            raise Invalid('Select valid records before exporting.')
        model = builder.build(svc, cid, ids, detailed, scope)
        fn, ctype = builder.RENDERERS[format]
        name = f"{model['case']['ref']}_{'detailed' if detailed else 'summary'}_{model['report_id']}.{format}"
        return Response(fn(model), media_type=ctype, headers={'Content-Disposition': f'attachment; filename="{name}"', 'X-Report-Id': model['report_id']})

    # ------------------------------------------------------------- bulk / monitoring
    @app.post('/api/bulk')
    async def bulk_run(file: UploadFile = File(...), disclosure_id: str = Form('')):
        if web_mode or disclosure_id:
            disclosed('bulk', None, {}, dict(disclosure_id=disclosure_id))
        data = await file.read(10 * 1024 * 1024 + 1)
        if len(data) > 10 * 1024 * 1024:
            raise Invalid('File exceeds 10 MB')
        try:
            rows, errors = bulk.read_rows(file.filename, data)
        except Exception as e:
            raise Invalid(str(e)[:300])
        if not rows:
            raise Invalid('No valid rows found. Required column: name.')
        st = settings()

        def work(job):
            res = bulk.run_bulk(data_dir, rows, st['threshold'], job, st['offline_mode'])
            svc.db.audit('bulk.run', None, {'rows': len(rows), 'invalid_rows': len(errors), 'job': job.id})
            return dict(rows=len(rows), invalid=errors, results=res)
        j = jobs.submit('bulk', work, None, f'Bulk screening ({len(rows)} rows)')
        return dict(j.as_dict(), invalid=errors, rows=len(rows))

    @app.get('/api/bulk/{jid}/export')
    def bulk_export(jid: str, format: str = 'csv'):
        job = jobs.get(jid)
        if not job or job.kind != 'bulk' or job.status != 'completed':
            raise NotFound('Bulk results unavailable. Run screening again to recreate the export.')
        data, ctype = bulk.export(job.result['results'], 'xlsx' if format == 'xlsx' else 'csv')
        return Response(data, media_type=ctype, headers={'Content-Disposition': f'attachment; filename="bulk_screening_{jid}.{format}"'})

    @app.get('/api/monitoring')
    def monitoring():
        today = date.today().isoformat()
        cs = svc.list_cases()
        return dict(due=[dict(id=c['id'], ref=c['ref'], name=c['profile'].get('full_name'), review_due=c['review_due'], status=c['status'])
                         for c in cs if c['review_due'] and c['review_due'] <= today and c['status'] != 'Closed'],
                    scheduled=[dict(id=c['id'], ref=c['ref'], name=c['profile'].get('full_name'), review_due=c['review_due'])
                               for c in cs if c['review_due'] and c['review_due'] > today and c['status'] != 'Closed'],
                    log=svc.db.get_setting('monitoring_log', []) or [], on_start=settings()['monitoring_on_start'],
                    note='Monitoring runs only while AML Intelligence is open. No background service is installed.')

    @app.post('/api/monitoring/run')
    def monitoring_run(payload: dict = Body(default={})):
        st = settings()
        return jobs.submit('monitoring', lambda job: bulk.rescreen(svc, payload.get('case_ids'), job, st['threshold'], st['offline_mode']),
                           None, 'Monitoring rescreen').as_dict()

    # ------------------------------------------------------------- jobs
    @app.get('/api/jobs')
    def list_jobs():
        return jobs.active()

    @app.get('/api/jobs/{jid}')
    def job(jid: str):
        j = jobs.get(jid)
        if not j:
            raise NotFound('Job not found')
        return j.as_dict()

    @app.post('/api/jobs/{jid}/cancel')
    def cancel(jid: str):
        j = jobs.get(jid)
        if not j:
            raise NotFound('Job not found')
        j.cancel.set()
        return j.as_dict()

    # ------------------------------------------------------------- settings / AI / security
    @app.get('/api/settings')
    def get_settings():
        return dict(settings(), secrets={k: bool(svc.db.get_secret(k)) for k in [*(k for k, v in research.CATALOGUE.items() if v[2]), 'openai', CH_KEY]})

    @app.put('/api/settings')
    def put_settings(payload: dict = Body(...)):
        s = settings()
        for k, v in payload.items():
            if k in DEFAULT_SETTINGS:
                s[k] = v
        s['threshold'] = min(0.99, max(0.6, float(s['threshold'])))
        svc.db.set_setting('app', s)
        svc.db.audit('settings.updated', None, {'keys': sorted(payload)})
        return s

    @app.put('/api/settings/secret/{name}')
    def put_secret(name: str, payload: dict = Body(...)):
        allowed = {k for k, v in research.CATALOGUE.items() if v[2]} | {'openai', CH_KEY}
        if name not in allowed:
            raise Invalid('Unknown secret')
        svc.db.set_secret(name, (payload.get('value') or '').strip())
        svc.db.audit('secret.updated', None, {'name': name, 'set': bool(payload.get('value'))})
        return {'stored': bool(payload.get('value'))}

    @app.get('/api/ai')
    def ai_settings():
        return orchestrator.settings_view(svc.db)

    @app.put('/api/ai')
    def put_ai(payload: dict = Body(...)):
        s = svc.db.get_setting('ai', {}) or {}
        for k in ('enabled', 'authorised', 'model', 'monthly_limit_usd', 'prices', 'send_customer_dob'):
            if k in payload:
                s[k] = payload[k]
        svc.db.set_setting('ai', s)
        svc.db.audit('ai.settings', None, {k: s.get(k) for k in ('enabled', 'authorised', 'model', 'monthly_limit_usd')})
        return orchestrator.settings_view(svc.db)

    @app.get('/api/audit')
    def audit(case_id: int | None = None, limit: int = 500):
        return svc.audit_log(case_id, min(limit, 5000))

    @app.get('/api/audit/verify')
    def audit_verify():
        return svc.db.verify_audit()

    @app.get('/api/security')
    def security():
        backups = sorted((data_dir / 'backups').glob('*.sqlite3'), reverse=True)
        return dict(encryption=crypto.method(), bind='127.0.0.1 only, per-session API token', audit=svc.db.verify_audit(),
                    backups=[dict(name=b.name, size=b.stat().st_size, created=datetime.fromtimestamp(b.stat().st_mtime, timezone.utc).isoformat(timespec='seconds')) for b in backups[:20]],
                    retention_days_closed=settings()['retention_days_closed'], data_dir=str(data_dir),
                    limitations=['Single-user workstation design; no multi-user role-based access control yet.',
                                 'Data is decryptable by anyone able to run code as the same Windows user — use full-disk encryption and endpoint protection.',
                                 'Exported reports and backups leave the encrypted store: handle them under your data-protection policy.',
                                 'Not penetration-tested or certified. Do not use real customer data before organisational approval.'])

    @app.post('/api/security/backup')
    def backup():
        name = f"backup_{datetime.now().strftime('%Y%m%d_%H%M%S')}.sqlite3"
        dest = svc.db.backup(data_dir / 'backups' / name)
        # Documents are encrypted files: copy alongside so the backup is complete.
        import shutil
        docs = data_dir / 'backups' / (name + '.documents')
        shutil.copytree(data_dir / 'documents', docs)
        svc.db.audit('backup.created', None, {'file': name})
        return dict(file=str(dest), documents=str(docs), note='Backups contain encrypted records; they can only be restored with this computer user’s key (keystore.json + Windows account).')

    @app.post('/api/security/retention/apply')
    def retention(payload: dict = Body(...)):
        days = int(settings()['retention_days_closed'] or 0)
        if days <= 0:
            raise Invalid('Retention is disabled. Set a retention period first.')
        cutoff = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
        due = [c for c in svc.list_cases() if c['status'] == 'Closed' and c['updated_at'] < cutoff and not c['is_demo']]
        if payload.get('confirm') != 'DELETE':
            return dict(would_delete=[c['ref'] for c in due], confirm_required=True)
        for c in due:
            svc.delete_case(c['id'])
        svc.db.audit('retention.applied', None, {'deleted': len(due), 'days': days})
        return dict(deleted=[c['ref'] for c in due])

    @app.get('/api/diagnostics')
    def diagnostics():
        integrity = svc.db.one('PRAGMA integrity_check')[0]
        try:
            import importlib.metadata as _md
            pdfium_v = _md.version('pypdfium2')
        except Exception as e:
            pdfium_v = f'unavailable: {e}'
        return dict(version=config.VERSION, python=sys.version.split()[0], platform=platform.platform(), sqlite=sqlite3.sqlite_version,
                    db_integrity=integrity, schema_version=svc.db.one('PRAGMA user_version')[0], audit=svc.db.verify_audit(),
                    ocr=ocr.status(), pdfium=pdfium_v, encryption=crypto.method(), lists=sanctions.status(data_dir),
                    source_health=svc.db.get_setting('source_health', {}) or {}, active_jobs=jobs.active(),
                    recent_failed_jobs=[dict(id=j.id, kind=j.kind, error=j.error, at=j.finished) for j in list(jobs.jobs.values())[-50:] if j.status == 'failed'],
                    counts={t: svc.db.one(f'SELECT COUNT(*) n FROM {t}')['n'] for t in ('cases', 'documents', 'candidates', 'decisions', 'findings', 'runs', 'audit')})

    @app.get('/api/diagnostics/export')
    def diagnostics_export():
        d = diagnostics()
        d['data_dir'] = '[redacted path]'
        d['note'] = 'Redacted diagnostic export: contains no customer data, names, API keys or document content.'
        for j in d['recent_failed_jobs']:
            j['error'] = (j['error'] or '')[:120]
        return Response(json.dumps(d, indent=2, default=str), media_type='application/json',
                        headers={'Content-Disposition': 'attachment; filename="aml_intelligence_diagnostics.json"'})

    # ------------------------------------------------------------- client criteria check
    @app.post('/api/cases/{cid}/criteria')
    def criteria_check(cid: int, payload: dict = Body(...)):
        from ..criteria import evidence as cev, judge as cj
        sends = bool(payload.get('urls') or payload.get('include_findings') or payload.get('use_ai'))
        if (web_mode and sends) or payload.get('disclosure_id'):
            disclosed('criteria', cid, dict(urls=payload.get('urls') or [], include_findings=bool(payload.get('include_findings')),
                                            use_ai=bool(payload.get('use_ai')), criteria=payload.get('criteria') or ''), payload)
        case = svc.get_case(cid)
        crit = cj.parse_criteria(payload.get('criteria', ''))
        if not crit:
            raise Invalid('Enter at least one criterion (one per line).')
        doc_ids = payload.get('document_ids') or [d['id'] for d in case['documents']]
        urls = [u.strip() for u in (payload.get('urls') or []) if u and u.strip()][:15]
        if payload.get('include_findings'):
            urls += [f['url'] for f in case['findings'] if f.get('url') and not f.get('is_simulated')][:10]
        urls = list(dict.fromkeys(urls))
        if urls and settings()['offline_mode']:
            raise Invalid('Offline mode is on — web pages cannot be fetched.')
        if payload.get('use_ai') and settings()['offline_mode']:
            raise Invalid('Offline mode is on. Use the local criteria check.')
        call = cj.ai_caller(svc.db) if payload.get('use_ai') else None
        if payload.get('use_ai') and not call:
            raise Invalid('OpenAI is not enabled/authorised (Application Settings → OpenAI).')

        def work(job):
            started = now()
            passages, sources = [], []
            docs = {d['id']: d for d in case['documents']}
            for did in doc_ids:
                if did not in docs:
                    continue
                pages = svc.document_pages(cid, did)
                ps = cev.passages_from_pages(did, docs[did]['filename'], pages)
                passages += ps
                sources.append(dict(kind='pdf', label=docs[did]['filename'], status=f'{len(pages)} pages, {len(ps)} passages'))
                job.source(docs[did]['filename'], 'Completed', f'{len(ps)} passages')
            for i, u in enumerate(urls, 1):
                if job.cancel.is_set():
                    break
                job.source(u, 'Fetching')
                try:
                    title, body, final, kind = cev.fetch_web(u)
                    if kind == 'pdf':
                        ps = [dict(p, kind='web', url=final, title=title, id=f'W{i}{p["id"]}') for p in cev.passages_from_pages(f'W{i}', title, body)]
                    else:
                        ps = cev.passages_from_web(i, final, title, body)
                    passages += ps
                    sources.append(dict(kind='web', label=title or final, url=final, status=f'{len(ps)} passages'))
                    job.source(u, 'Completed', f'{len(ps)} passages')
                except Exception as ex:
                    sources.append(dict(kind='web', label=u, url=u, status=f'Unavailable — {str(ex)[:150]}'))
                    job.source(u, 'Unavailable', str(ex)[:200])
            job.update('Comparing evidence with criteria', 70)
            res = cj.evaluate(crit, passages, call)
            res.update(criteria_text=payload.get('criteria', ''), sources=sources, used_ai=bool(call))
            run_id = svc.save_run(cid, 'criteria', 'Complete', res, started)
            return dict(run_id=run_id, summary=res['summary'])
        svc.db.audit('criteria.requested', cid, {'criteria': len(crit), 'documents': len(doc_ids), 'urls': len(urls), 'ai': bool(call)})
        return jobs.submit('criteria', work, cid, f'Criteria check ({len(crit)} criteria)').as_dict()

    @app.get('/api/cases/{cid}/criteria/{run_id}/dashboard.html')
    def criteria_dashboard(cid: int, run_id: int):
        import base64
        from ..criteria import dashboard
        case = svc.get_case(cid)
        run = next((r for r in case['runs'] if r['id'] == run_id and r['kind'] == 'criteria'), None)
        if not run:
            raise NotFound('Criteria check not found')
        lp = branding.logo_path(data_dir)
        out = dashboard.render(case, run, base64.b64encode(lp.read_bytes()).decode() if lp else None)
        return Response(out, media_type='text/html; charset=utf-8', headers={'Content-Disposition': f'attachment; filename="{case["ref"]}_criteria_check_{run_id}.html"'})

    # ------------------------------------------------------------- four-eyes review
    @app.get('/api/four-eyes')
    def get_four_eyes():
        return dict(svc.four_eyes(), supervisors=svc.list_supervisors())

    @app.put('/api/four-eyes')
    def put_four_eyes(payload: dict = Body(...)):
        return dict(svc.set_four_eyes(payload.get('enabled'), payload.get('decisions') or [], payload.get('risk_based'), payload.get('sample_rate')),
                    supervisors=svc.list_supervisors())

    @app.post('/api/supervisors')
    def add_supervisor(payload: dict = Body(...)):
        svc.add_supervisor(payload.get('name'), payload.get('pin'))
        return svc.list_supervisors()

    @app.delete('/api/supervisors')
    def del_supervisor(name: str):
        svc.remove_supervisor(name)
        return svc.list_supervisors()

    @app.post('/api/cases/{cid}/decisions/{did}/review')
    def review(cid: int, did: int, payload: dict = Body(...)):
        if web_mode:
            original = svc.db.one('SELECT analyst,data FROM decisions WHERE case_id=? AND id=?', (cid, did))
            if original:
                from ..security.crypto import decrypt_json
                auto=decrypt_json(original['data']).get('automatic') or {}
                if analyst().casefold() in {who.casefold() for who in auto.get('verified_by',[])}:
                    raise Invalid('The verifier cannot approve their own automated batch.')
            if original and original['analyst'].casefold() == analyst().casefold():
                raise Invalid('A different signed-in reviewer must check this decision.')
        return svc.review_decision(cid, did, payload.get('supervisor', ''), payload.get('pin', ''), payload.get('outcome', ''), payload.get('comment', ''))

    # ------------------------------------------------------------- scheduling / app control
    @app.get('/api/monitoring/schedule')
    def get_schedule():
        return scheduler.status()

    @app.put('/api/monitoring/schedule')
    def put_schedule(payload: dict = Body(...)):
        try:
            r = scheduler.enable(payload.get('time') or '07:30') if payload.get('enabled') else scheduler.disable()
        except (RuntimeError, ValueError) as e:
            raise Invalid(str(e))
        svc.db.audit('monitoring.schedule', None, {'enabled': bool(payload.get('enabled')), 'time': payload.get('time')})
        return r

    @app.post('/api/shutdown')
    def shutdown():
        if not on_shutdown:
            raise Invalid('This instance cannot be stopped from the interface.')
        svc.db.audit('app.quit', None, {})
        threading.Timer(0.5, on_shutdown).start()
        return {'stopping': True}

    @app.post('/api/ai/test')
    def ai_test():
        try:
            return orchestrator.test_connection(svc.db)
        except orchestrator.AIRejected as e:
            raise Invalid(str(e))

    # ------------------------------------------------------------- live self-test
    @app.post('/api/selftest')
    def selftest():
        st = settings()

        def work(job):
            out = dict(at=now(), lists={}, research={}, openai=None, ocr=ocr.status(), logo=None)
            keys = list(sanctions.LISTS)
            total = len(keys) + len(st['research_sources']) + 2
            done = 0
            for k in keys:
                if job.cancel.is_set():
                    break
                job.source(f'List · {k}', 'Downloading')
                t0 = time.time()
                try:
                    _, m, _ = sanctions.load(data_dir, k, refresh=True)
                    if m.get('refresh_error'):
                        raise RuntimeError(m['refresh_error'])
                    out['lists'][k] = dict(ok=True, records=m['count'], published=m['published'], seconds=round(time.time() - t0, 1))
                    job.source(f'List · {k}', 'Completed', f"{m['count']} records, published {m['published']}")
                except Exception as e:
                    out['lists'][k] = dict(ok=False, error=str(e)[:300])
                    job.source(f'List · {k}', 'Unavailable', str(e)[:200])
                done += 1
                job.update('Checking official lists', 100 * done / total)
            keys_ = {k: svc.db.get_secret(k) for k, v in research.CATALOGUE.items() if v[2]}
            for srcname in st['research_sources']:
                if job.cancel.is_set():
                    break
                job.source(srcname, 'Checking')
                res = research.run(['United Nations'], srcname != 'GLEIF', [srcname], keys_, None, job.cancel)
                stt = res['statuses'].get(srcname, {}).get('status', 'Unknown')
                err = next((e['error'] for e in res['errors'] if e['source'] == srcname), '')
                ok = stt.startswith('Completed')
                out['research'][srcname] = dict(ok=ok, status=stt, error=err[:200], results=res['statuses'].get(srcname, {}).get('results'))
                job.source(srcname, 'Completed' if ok else stt, err[:200])
                done += 1
                job.update('Checking research sources', 100 * done / total)
            health = svc.db.get_setting('source_health', {}) or {}
            health.update({k: dict(status='OK' if v['ok'] else v['status'], error=v['error'], checked_at=out['at']) for k, v in out['research'].items()})
            svc.db.set_setting('source_health', health)
            if svc.db.get_secret('openai'):
                job.source('OpenAI API', 'Checking')
                try:
                    r = orchestrator.test_connection(svc.db)
                    out['openai'] = dict(ok=True, models=len(r['models']), selected=r['selected'])
                    job.source('OpenAI API', 'Completed', f"{len(r['models'])} models available; using {r['selected']}")
                except Exception as e:
                    out['openai'] = dict(ok=False, error=str(e)[:200])
                    job.source('OpenAI API', 'Unavailable', str(e)[:200])
            else:
                job.source('OpenAI API', 'Skipped — no key stored')
            if not branding.logo_path(data_dir):
                try:
                    branding.fetch_official(data_dir)
                    out['logo'] = dict(ok=True)
                    job.source('XM logo (xm.com)', 'Completed')
                except Exception as e:
                    out['logo'] = dict(ok=False, error=str(e)[:200])
                    job.source('XM logo (xm.com)', 'Unavailable', str(e)[:200])
            out['ocr_ok'] = out['ocr']['available']
            job.source('Local OCR (Tesseract)', 'Completed' if out['ocr_ok'] else 'Skipped — not installed', out['ocr']['message'])
            svc.db.set_setting('selftest_last', out)
            svc.db.audit('selftest.run', None, {'lists_ok': sum(v['ok'] for v in out['lists'].values()), 'research_ok': sum(v['ok'] for v in out['research'].values())})
            return out
        return jobs.submit('selftest', work, None, 'Live self-test').as_dict()

    @app.get('/api/selftest/last')
    def selftest_last():
        return svc.db.get_setting('selftest_last') or {}

    @app.post('/api/logo/official')
    def official_logo():
        try:
            r = branding.fetch_official(data_dir)
        except Exception as e:
            raise Invalid(f'Could not download the official logo from xm.com: {str(e)[:200]}. You can upload the approved file instead.')
        svc.db.audit('branding.official_logo', None, {'source': r['source']})
        return r

    # ------------------------------------------------------------- demo
    @app.post('/api/demo/load')
    def load_demo():
        return {'case_id': demo.load(svc)}

    @app.post('/api/demo/practice')
    def practice_case():
        return {'case_id': demo.practice(svc)}

    @app.get('/api/demo/report.pdf')
    def demo_pdf():
        return Response(demo.build_pdf(), media_type='application/pdf', headers={'Content-Disposition': 'attachment; filename="Fictional_Demo_Screening_Report.pdf"'})

    @app.post('/api/logo')
    async def upload_logo(file: UploadFile = File(...)):
        raw = await file.read(2_000_001)
        if len(raw) > 2_000_000:
            raise Invalid('Logo exceeds 2 MB')
        try:
            png = branding.normalise_image(raw)
        except Exception as e:
            raise Invalid(f'Unusable image: {str(e)[:120]}')
        (data_dir / 'logo.png').write_bytes(png)
        s = settings()
        s['logo'] = True
        svc.db.set_setting('app', s)
        svc.db.audit('branding.logo_uploaded', None, {})
        return {'ok': True}

    @app.delete('/api/logo')
    def delete_logo():
        p = data_dir / 'logo.png'
        if p.exists():
            p.unlink()
        s = settings()
        s['logo'] = None
        s['auto_official_logo'] = False
        svc.db.set_setting('app', s)
        return {'ok': True}

    @app.get('/logo.png')
    def logo():
        p = data_dir / 'logo.png'
        if not p.exists():
            raise HTTPException(404)
        return FileResponse(p, media_type='image/png', headers={'Cache-Control': 'no-cache'})

    # ------------------------------------------------------------- UBO Check (separate from company screening)
    @app.get('/api/ubo')
    def ubo_list():
        return ubo.list()

    @app.post('/api/ubo')
    def ubo_create(payload: dict = Body(...)):
        r = ubo.create(payload.get('company'), payload.get('threshold') or 25, payload.get('case_id'))
        if payload.get('import_from_case') and payload.get('case_id'):
            ubo.import_from_case(r['id'])
        return ubo.get(r['id'])

    @app.get('/api/ubo/jurisdictions')
    def ubo_jurisdictions():
        data = json.loads((Path(__file__).resolve().parents[1] / 'data' / 'registries.json').read_text(encoding='utf-8'))
        return [dict(code=j['code'], name=j['name'], api='Companies House API' if j['code'] == 'GB' else None,
                     registry=j.get('registry_name'), status=j.get('status')) for j in data['jurisdictions']]

    @app.post('/api/ubo/find')
    def ubo_find(payload: dict = Body(...)):
        """Find a company on the registers by its name only (sent after the disclosure screen)."""
        name = ' '.join(str(payload.get('name') or '').split())[:160]
        disclosed('ubo_find', None, dict(name=name), payload)
        if settings()['offline_mode']:
            raise Invalid('Offline mode is on — the registers cannot be searched (Settings).')
        return ubo.find_company(name, svc.db.get_secret(CH_KEY))

    @app.post('/api/ubo/demo')
    def ubo_demo_load():
        return ubo.get(ubo_demo.load(ubo))

    @app.get('/api/ubo/{uid}')
    def ubo_get(uid: int):
        return ubo.get(uid)

    @app.put('/api/ubo/{uid}')
    def ubo_update(uid: int, payload: dict = Body(...)):
        return ubo.update(uid, payload)

    @app.delete('/api/ubo/{uid}')
    def ubo_delete(uid: int):
        ubo.delete(uid)
        return {'ok': True}

    @app.post('/api/ubo/{uid}/owners')
    def ubo_add_owner(uid: int, payload: dict = Body(...)):
        return ubo.add_owner(uid, payload)

    @app.put('/api/ubo/{uid}/owners/{oid}')
    def ubo_edit_owner(uid: int, oid: str, payload: dict = Body(...)):
        return ubo.edit_owner(uid, oid, payload)

    @app.delete('/api/ubo/{uid}/owners/{oid}')
    def ubo_remove_owner(uid: int, oid: str):
        return ubo.remove_owner(uid, oid)

    @app.post('/api/ubo/{uid}/import-from-case')
    def ubo_import(uid: int):
        return ubo.import_from_case(uid)

    @app.post('/api/ubo/{uid}/register-owners')
    def ubo_register_owner(uid: int, payload: dict = Body(...)):
        return ubo.add_register_owner_manually(uid, payload)

    @app.delete('/api/ubo/{uid}/register-owners/{rid}')
    def ubo_register_owner_remove(uid: int, rid: str):
        return ubo.remove_register_owner(uid, rid)

    @app.post('/api/ubo/{uid}/registry')
    def ubo_registry(uid: int, payload: dict = Body(default={})):
        c = ubo.get(uid)
        if c['registry_plan']:                     # something is sent (company number / LEI) → confirmed disclosure needed
            disclosed('ubo_registry', None, dict(check_id=uid), payload)
            if settings()['offline_mode'] and not c['is_demo']:
                raise Invalid('Offline mode is on — the public registers cannot be contacted (Settings).')
        key = svc.db.get_secret(CH_KEY)
        return jobs.submit('ubo_registry', lambda job: ubo.fetch_registry(uid, key, job), None, 'UBO — public register').as_dict()

    @app.post('/api/ubo/{uid}/sanctions')
    def ubo_sanctions(uid: int, payload: dict = Body(default={})):
        disclosed('ubo_sanctions', None, dict(check_id=uid), payload)
        st = settings()
        srcs = [s for s in (payload.get('sources') or list(sanctions.LISTS)) if s in sanctions.LISTS]
        thr = float(payload.get('threshold') or st['threshold'])
        return jobs.submit('ubo_sanctions', lambda job: ubo.run_sanctions(uid, data_dir, srcs, thr, st['offline_mode'], bool(payload.get('refresh')), job),
                           None, 'UBO — sanctions screening of owners').as_dict()

    @app.post('/api/ubo/{uid}/research')
    def ubo_research(uid: int, payload: dict = Body(default={})):
        st = settings()
        enabled = [s for s in (payload.get('sources') or st['research_sources']) if s in research.CATALOGUE]
        disclosed('ubo_research', None, dict(check_id=uid, sources=payload.get('sources') or None), payload)
        if st['offline_mode']:
            raise Invalid('Offline mode is on — external research is disabled (Settings).')
        keys = {k: svc.db.get_secret(k) for k, v in research.CATALOGUE.items() if v[2]}
        return jobs.submit('ubo_research', lambda job: ubo.run_research(uid, enabled, keys, job), None, 'UBO — PEP & adverse media').as_dict()

    @app.put('/api/ubo/{uid}/findings/{fid}')
    def ubo_finding(uid: int, fid: str, payload: dict = Body(...)):
        return ubo.set_finding(uid, fid, payload.get('status'), payload.get('note') or '')

    @app.put('/api/ubo/{uid}/reviews/{key:path}')
    def ubo_review(uid: int, key: str, payload: dict = Body(...)):
        return ubo.set_owner_review(uid, key, payload.get('status'), payload.get('note') or '')

    @app.post('/api/ubo/{uid}/signoff')
    def ubo_signoff(uid: int, payload: dict = Body(...)):
        return ubo.sign_off(uid, payload.get('conclusion'), payload.get('rationale'))

    @app.post('/api/ubo/{uid}/reopen')
    def ubo_reopen(uid: int, payload: dict = Body(...)):
        return ubo.reopen(uid, payload.get('reason'))

    @app.get('/api/ubo/{uid}/report.pdf')
    def ubo_report_pdf(uid: int):
        model = ubo.report_model(uid)
        model['_ref'] = model['check']['ref']
        return Response(ubo_report.to_pdf(model), media_type='application/pdf',
                        headers={'Content-Disposition': f'attachment; filename="{model["_ref"]}_UBO_report_{model["report_id"]}.pdf"', 'X-Report-Id': model['report_id']})

    # ------------------------------------------------------------- Quick Search (manual links) inside the app
    QS_CSP = ("default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; "
              "form-action 'none'; connect-src 'none'; frame-ancestors 'self'")

    @app.get('/quick-search.html')
    def quick_search_page():
        p = Path(__file__).resolve().parents[1] / 'data' / 'quick_search.html'
        if not p.exists():
            return HTMLResponse('<p>Quick Search has not been built. Run: python tools/build_quick_search.py</p>', status_code=500)
        # The page itself cannot contact any server (connect-src 'none'); the searches open in new tabs from the analyst's browser.
        return HTMLResponse(p.read_text(encoding='utf-8'), headers={'Content-Security-Policy': QS_CSP})

    @app.post('/api/quicksearch/opened')
    def quick_search_opened(payload: dict = Body(...)):
        from urllib.parse import urlsplit
        url = str(payload.get('url') or '')[:2000]
        parts = urlsplit(url)
        if parts.scheme != 'https' or not parts.hostname:
            raise HTTPException(400, 'Only https search links are recorded.')
        cid = payload.get('case_id')
        if not isinstance(cid, int) or not svc.db.one('SELECT 1 FROM cases WHERE id=?', (cid,)):
            cid = None
        # The audit trail never holds personal data: the searched name is recorded as a fingerprint, the address without its query.
        import hashlib
        detail = {'tool': 'Quick Search (manual, opened in the analyst\'s browser)', 'source': parts.hostname, 'page': parts.path[:200],
                  'label': str(payload.get('label') or '')[:200],
                  'searched_name_sha256': hashlib.sha256(' '.join(str(payload.get('name') or '').lower().split()).encode()).hexdigest()[:16],
                  'query_sha256': hashlib.sha256(parts.query.encode()).hexdigest()[:16],
                  'subject_type': 'company' if payload.get('kind') == 'company' else 'individual',
                  'country': str(payload.get('country') or '')[:12] or None}
        svc.db.audit('manual_search.opened', cid, detail)
        return {'ok': True}

    # ------------------------------------------------------------- web UI
    @app.get('/{path:path}')
    def spa(path: str):
        if path.startswith('api/'):
            raise HTTPException(404)
        # Direct HTML entry points need the same runtime mode and session
        # handling as the site root. Never serve the raw template here.
        if path in ('index.html', 'AML_Intelligence.html'):
            path = ''
        target = (web / path).resolve()
        if path and target.is_file() and web.resolve() in target.parents:
            return FileResponse(target)
        if path.endswith('.html'):      # an unknown page must never fall back to the app itself (it would show the app inside a frame)
            raise HTTPException(404)
        index = web / 'index.html'
        if not index.exists():
            return HTMLResponse('<h1>AML Intelligence</h1><p>The web interface has not been built. See docs/TECHNICAL.md.</p>', status_code=500)
        html_ = index.read_text(encoding='utf-8').replace('__AML_TOKEN__', '' if web_mode else token).replace('__AML_MODE__', mode)
        return HTMLResponse(html_)

    if fetch_logo and settings()['auto_official_logo'] and not settings()['offline_mode'] and not branding.logo_path(data_dir):
        def _logo():
            try:
                branding.fetch_official(data_dir)
                svc.db.audit('branding.official_logo', None, {'source': branding.LOGO_URL, 'auto': True})
            except Exception:
                pass  # offline or blocked: the app keeps its wordmark; Settings offers retry/upload
        threading.Thread(target=_logo, daemon=True).start()
    if start_scheduler:
        sched = NewsScheduler(news, offline=lambda: settings()['offline_mode'], fatf=fatf)
        app.state.news_scheduler = sched
        sched.start()
    if settings()['monitoring_on_start']:
        jobs.submit('monitoring', lambda job: bulk.rescreen(svc, None, job, settings()['threshold'], settings()['offline_mode']), None, 'Start-up monitoring rescreen')
    return app
