"""Regulatory news: source catalogue health, versioned notices and the team review inbox.

Separation rule: nothing in this module reads or writes screening tables, list caches, cases, candidates or decisions.
A news item can suggest a rescreen; it can never change a screening status.

Statuses (team review, shared):   Historical · New · Assigned · Awaiting review · Closed
Personal read state (per person):  read version per reader, kept in news_reads — independent of team status.
"""
import difflib
import hashlib
import hmac
import json
import re
import threading
import time
import shutil
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlencode

from ..security import crypto
from ..storage.db import analyst, now
from . import authorities as AUTH, catalogue, enrich, fetch, fsca, manual, parsers, registers

STATUSES = ['Historical', 'New', 'Assigned', 'Awaiting review', 'Closed']
CLOSURE_OUTCOMES = ['No action required', 'Action completed', 'Not applicable to our entities', 'Monitoring only']
APPLICABILITY = ['Unconfirmed', 'Applies', 'Does not apply']
VIEWS = ['new', 'mine', 'awaiting', 'overdue', 'applicability', 'open', 'all', 'historical']
PDF_BUDGET = 3          # PDF documents opened per source refresh to read dates
REG_DETAIL_BUDGET = 6   # detail pages / documents opened per regulator source refresh
RECENT_DAYS = 14          # notices this recent are re-read on each refresh to detect amendments
DETAIL_BUDGET = 25        # max notice pages read per refresh (politeness)
POLITE_DELAY = 1.0        # seconds between requests to the same publisher
ISCAN_INITIAL = 150       # newest I-SCAN warning pages read on the first check
ISCAN_BUDGET = 150        # new I-SCAN warning pages read per later check
ISCAN_MAX_SITEMAPS = 20
DROP_SETTLE_SECONDS = 5   # a file must be unchanged this long before the drop folder imports it
DEFAULTS = dict(enabled=True, auto_refresh=True)
_pin_failures = {}


class NewsError(ValueError):
    pass


def _robots_refused(err):
    """The publisher refused automated reading (robots.txt or an anti-bot browser check) — not a technical failure."""
    return bool(err) and (('robots.txt' in err and 'disallows' in err) or 'anti-bot browser check' in err)


def _utc(s):
    return datetime.fromisoformat(s) if s else None


def _kind(sid):
    return catalogue.SOURCES.get(sid, {}).get('kind')


def _authorities_of(src):
    return src.get('authorities') or [src.get('authority', 'ofac')]


class NewsService:
    def __init__(self, db, data_dir, fetcher=None, sleep=time.sleep, raw_fetcher=None, list_loader=None):
        self.db = db
        self.data_dir = Path(data_dir)
        self.list_loader = list_loader          # (data_dir, key) → meta; default: the screening list cache (downloads when older than 24 h)
        self.raw_fetcher = raw_fetcher if raw_fetcher is not None else (None if fetcher else fetch.fetch_raw)
        self.dir = Path(data_dir) / 'news_evidence'
        self.dir.mkdir(parents=True, exist_ok=True)
        self.fetcher = fetcher or fetch.get
        self._real_fetch = fetcher is None
        self.sleep = sleep
        self._locks = {k: threading.Lock() for k in catalogue.SOURCES}
        self._post_save, self._extra = {}, {}
        self._import_lock = threading.Lock()
        self.drop = Path(data_dir) / 'news_import'
        self._prepare_drop_folder()
        self._load_custom()
        with self.db.tx() as c:
            for sid, s in catalogue.SOURCES.items():
                c.execute('INSERT OR IGNORE INTO news_sources(id, interval_minutes) VALUES(?,?)', (sid, s['default_interval']))
        if self.db.one('SELECT COUNT(*) n FROM news_items WHERE doc_type IS NULL')['n']:
            self.reenrich(only_missing=True)

    # ------------------------------------------------------------------ sources added in Settings (2.0)
    def _load_custom(self):
        """Authorities and official feeds that an administrator added. They live in this database's settings; nothing is coded."""
        for k in [k for k in catalogue.SOURCES if k.startswith('custom_')]:
            del catalogue.SOURCES[k]
        for k in [k for k in AUTH.AUTHORITIES if k.startswith('custom_')]:
            del AUTH.AUTHORITIES[k]
        for k, a in (self.db.get_setting('news_custom_authorities', {}) or {}).items():
            AUTH.AUTHORITIES[k] = dict(a, manual=[])
        for src in self.db.get_setting('news_custom_sources', []) or []:
            a = AUTH.AUTHORITIES.get(src['authority'], {})
            catalogue.SOURCES[src['id']] = dict(src, publisher=a.get('name'), jurisdiction=a.get('jurisdiction'),
                                                access='Official RSS / Atom feed added in Settings.', official_categories=[src['section_doc_type']],
                                                verified_how='added and tested by an administrator on this computer', verified=src.get('added', '')[:10])
            self._locks.setdefault(src['id'], threading.Lock())

    def custom_links(self):
        return self.db.get_setting('news_custom_links', []) or []

    def custom_view(self):
        return dict(authorities=[dict(key=k, **v) for k, v in (self.db.get_setting('news_custom_authorities', {}) or {}).items()],
                    sources=self.db.get_setting('news_custom_sources', []) or [], links=self.custom_links(),
                    all_authorities=[dict(key=k, short=v['short'], name=v['name'], jurisdiction=v['jurisdiction']) for k, v in AUTH.AUTHORITIES.items()],
                    doc_types=AUTH.DOC_TYPES)

    def add_custom(self, payload, actor=None):
        """Add an official source: kind 'feed' (RSS/Atom, read automatically) or 'link' (a page a person checks by hand)."""
        from urllib.parse import urlsplit
        kind = payload.get('kind')
        if kind not in ('feed', 'link'):
            raise NewsError('Choose "Official feed" or "Check by hand".')
        url = str(payload.get('url') or '').strip()
        u = urlsplit(url)
        if u.scheme != 'https' or not u.hostname or u.username or u.password:
            raise NewsError('Enter the full official address starting with https://')
        name = ' '.join(str(payload.get('name') or '').split())[:160]
        if len(name) < 3:
            raise NewsError('Give the source a name (e.g. "FSA — Press releases").')
        key = payload.get('authority')
        auths = dict(self.db.get_setting('news_custom_authorities', {}) or {})
        if not key:
            na = payload.get('new_authority') or {}
            a_name, short, jur = (' '.join(str(na.get(x) or '').split()) for x in ('name', 'short', 'jurisdiction'))
            if len(a_name) < 3 or len(short) < 2 or len(jur) < 2:
                raise NewsError('For a new authority, enter its full name, short name and jurisdiction.')
            key = 'custom_' + re.sub(r'[^a-z0-9]+', '_', short.lower()).strip('_')[:30]
            if key in AUTH.AUTHORITIES and key not in auths:
                raise NewsError('An authority with this short name already exists — choose it from the list.')
            auths[key] = dict(name=a_name[:160], short=short[:30], jurisdiction=jur[:80], website=f'https://{u.hostname}',
                              remit=' '.join(str(na.get('remit') or '').split())[:300] or 'Added in Settings.', aliases=[short.lower(), a_name.lower()])
            self.db.set_setting('news_custom_authorities', auths)
        elif key not in AUTH.AUTHORITIES:
            raise NewsError('Unknown authority.')
        doc_type = payload.get('doc_type') if payload.get('doc_type') in AUTH.DOC_TYPES else 'Announcement'
        if kind == 'link':
            links = self.custom_links() + [dict(id=uuid.uuid4().hex[:12], authority=key, name=name, url=url, added=now(), added_by=actor or self.me())]
            self.db.set_setting('news_custom_links', links)
            self.db.audit('news.custom_link_added', None, {'authority': key, 'host': u.hostname}, actor=actor)
            self._load_custom()
            return dict(added=links[-1], test=None)
        sid = 'custom_' + uuid.uuid4().hex[:10]
        src = dict(id=sid, authority=key, name=name, url=url, allowed_hosts=[u.hostname.lower()], kind='rss', category_map={},
                   section_doc_type=doc_type, verified='admin', default_interval=360, covers=[doc_type],
                   coverage_note='Official feed added in Settings by an administrator.', added=now(), added_by=actor or self.me())
        self.db.set_setting('news_custom_sources', (self.db.get_setting('news_custom_sources', []) or []) + [src])
        self._load_custom()
        with self.db.tx() as c:
            c.execute('INSERT OR IGNORE INTO news_sources(id, interval_minutes) VALUES(?,?)', (sid, 360))
        self.db.audit('news.custom_source_added', None, {'source': sid, 'authority': key, 'host': u.hostname}, actor=actor)
        try:
            test = dict(ok=True, result=self.refresh(sid, actor=actor))
        except NewsError as e:
            test = dict(ok=False, error=str(e))
        return dict(added=src, test=test)

    def remove_custom(self, item_id, actor=None):
        srcs = self.db.get_setting('news_custom_sources', []) or []
        links = self.custom_links()
        if any(x['id'] == item_id for x in srcs):
            self.db.set_setting('news_custom_sources', [x for x in srcs if x['id'] != item_id])
            with self.db.tx() as c:
                c.execute('UPDATE news_sources SET enabled=0 WHERE id=?', (item_id,))   # stored updates are kept (audit trail)
        elif any(x['id'] == item_id for x in links):
            self.db.set_setting('news_custom_links', [x for x in links if x['id'] != item_id])
        else:
            raise NewsError('Not found.')
        self.db.audit('news.custom_removed', None, {'id': item_id}, actor=actor)
        self._load_custom()
        return self.custom_view()

    # ------------------------------------------------------------------ settings, people, entities
    def settings(self):
        return {**DEFAULTS, **(self.db.get_setting('news', {}) or {})}

    def set_settings(self, **kw):
        s = self.settings()
        for k in DEFAULTS:
            if k in kw and kw[k] is not None:
                s[k] = bool(kw[k])
        self.db.set_setting('news', s)
        self.db.audit('news.settings_updated', None, {k: s[k] for k in DEFAULTS})
        return s

    @staticmethod
    def me():
        return analyst()

    def team(self):
        members = list(self.db.get_setting('news_team', []) or [])
        names = {m['name'].casefold() for m in members}
        for s in self.db.get_setting('supervisors', []) or []:
            if s['name'].casefold() not in names:
                members.append(dict(name=s['name'], role='reviewer', from_supervisors=True))
                names.add(s['name'].casefold())
        if self.me().casefold() not in names:
            members.insert(0, dict(name=self.me(), role='analyst', current_user=True))
        return members

    def set_team(self, members):
        clean = []
        for m in members or []:
            name = ' '.join(str(m.get('name', '')).split())[:80]
            role = m.get('role', 'analyst')
            if not name:
                continue
            if role not in ('analyst', 'reviewer', 'administrator'):
                raise NewsError(f'Unknown role for {name}: use analyst, reviewer or administrator')
            if name.casefold() not in {c['name'].casefold() for c in clean}:
                clean.append(dict(name=name, role=role))
        self.db.set_setting('news_team', clean)
        self.db.audit('news.team_updated', None, {'members': len(clean)})
        return self.team()

    def entities(self):
        return self.db.get_setting('news_entities', []) or []

    def set_entities(self, rows):
        clean = []
        for r in rows or []:
            name = ' '.join(str(r.get('name', '')).split())[:120]
            if not name:
                continue
            clean.append(dict(name=name, **{k: ' '.join(str(r.get(k, '')).split())[:200] for k in
                                            ('regulator', 'licence_type', 'jurisdiction', 'services', 'client_types')}))
        names = [c['name'].casefold() for c in clean]
        if len(names) != len(set(names)):
            raise NewsError('Each entity name must be unique.')
        self.db.set_setting('news_entities', clean)
        self.db.audit('news.entities_updated', None, {'entities': len(clean)})
        self.reenrich()
        return clean

    def watchlists(self):
        return self.db.get_setting('news_watchlists', []) or []

    def set_watchlists(self, rows):
        clean = []
        for r in rows or []:
            name = ' '.join(str(r.get('name', '')).split())[:80]
            terms = [' '.join(str(t).split())[:80] for t in (r.get('terms') or []) if str(t).strip()]
            if not name or not terms:
                continue
            kind = r.get('kind', 'theme')
            if kind not in ('firm', 'theme'):
                raise NewsError('Watchlist kind must be firm or theme')
            clean.append(dict(name=name, kind=kind, terms=terms[:20]))
        self.db.set_setting('news_watchlists', clean)
        self.db.audit('news.watchlists_updated', None, {'watchlists': len(clean)})
        self.reenrich()
        return clean

    def rules(self):
        return self.db.get_setting('news_priority_rules') or enrich.default_rules()

    def set_rules(self, rules):
        try:
            clean = enrich.validate_rules(rules)
        except ValueError as e:
            raise NewsError(str(e)) from e
        before = self.rules()
        self.db.set_setting('news_priority_rules', clean)
        self.db.audit('news.priority_rules_updated', None, {'rules_before': len(before), 'rules_after': len(clean)})
        return clean

    def reset_rules(self):
        self.db.set_setting('news_priority_rules', None)
        self.db.audit('news.priority_rules_reset', None, {})
        return self.rules()

    def _context(self, sid, content, categories):
        src = catalogue.SOURCES.get(sid, {})
        authority = content.get('authority') or src.get('authority', 'ofac')
        title = content.get('title') or ''
        if authority == 'ofac':
            doc_type, binding, why = enrich.ofac_doc_type(categories, content.get('official_category') or '')
        else:
            fc = content.get('feed_categories') or []
            mapped = next((src.get('category_map', {}).get(c) for c in fc if c in src.get('category_map', {}) and c != 'Latest Publication'), None)
            for prx, ptype in src.get('path_types', []):
                if re.search(prx, content.get('url') or ''):
                    mapped = mapped or ptype
                    break
            doc_type, binding, why = enrich.classify(title, mapped or content.get('section_doc_type') or src.get('section_doc_type'), fc)
        text = '\n'.join([title] + (content.get('summary') or [])[:20] + (content.get('body_lines') or [])[:400])[:20000]
        tags = enrich.tags_for(text)
        watch = enrich.watch_hits(text, self.watchlists())
        imp = enrich.impact(authority, doc_type, text, self.entities())
        if src.get('kind') == 'list_diff':
            doc_type, binding, why = 'Sanctions list update', AUTH.BINDING['Sanctions list update'], 'Comparison of two official downloads of the consolidated list'
        ctx = dict(doc_type=doc_type, categories=categories, tags=tags, authority=authority, impact=imp, watch=watch)
        prio, prio_why = enrich.prioritise(self.rules(), ctx)
        if content.get('customer_matches'):
            n = len({m['case_ref'] for m in content['customer_matches']})
            prio, prio_why = 'Critical', f'A new or amended listing may match the customer in {n} open case(s) — review now (name only, not confirmed)'
        ref = content.get('reference') or enrich.reference_for([('title', title)] + [(b.get('location', ''), b.get('text', '')) for b in content.get('blocks', [])[:5]])
        return dict(authority=authority, doc_type=doc_type, binding=binding, doc_type_reason=why, tags=tags, watch=watch, impact=imp,
                    priority=prio, priority_reason=prio_why, reference=ref)

    def reenrich(self, only_missing=False, open_only=False):
        """Recompute type, tags, watchlist hits, entity impact and (unless overridden) priority from the stored current version."""
        n = 0
        rows = self.db.query('SELECT i.*, v.content FROM news_items i JOIN news_versions v ON v.item_id=i.id AND v.version=i.version'
                             + (' WHERE i.doc_type IS NULL' if only_missing else " WHERE i.review_status NOT IN ('Closed')" if open_only else ''))
        with self.db.tx() as c:
            for r in rows:
                content = json.loads(r['content'])
                ctx = self._context(r['source_id'], content, json.loads(r['categories']))
                prio = (r['priority'], r['priority_reason']) if r['priority_overridden'] else (ctx['priority'], ctx['priority_reason'])
                c.execute('''UPDATE news_items SET authority=?, doc_type=?, doc_type_reason=?, binding=?, tags=?, reference=?, watch=?, impact=?,
                             priority=?, priority_reason=? WHERE id=?''',
                          (ctx['authority'], ctx['doc_type'], ctx['doc_type_reason'], ctx['binding'], json.dumps(ctx['tags']),
                           json.dumps(ctx['reference']) if ctx['reference'] else None, json.dumps(ctx['watch']), json.dumps(ctx['impact']), *prio, r['id']))
                n += 1
        return n

    def apply_rules(self):
        n = self.reenrich(open_only=True)
        self.db.audit('news.priority_rules_applied', None, {'items': n})
        return dict(items=n)

    # ------------------------------------------------------------------ source catalogue
    def _src_row(self, sid):
        r = self.db.one('SELECT * FROM news_sources WHERE id=?', (sid,))
        if not r or sid not in catalogue.SOURCES:
            raise NewsError('Unknown source')
        return r

    @staticmethod
    def freshness(r):
        if _kind(r['id']) == 'manual':
            return dict(status='Manual', tone='info', detail=(f'Manual import — last file imported {r["last_success"][:16].replace("T", " ")} UTC.'
                                                               if r['last_success'] else 'Manual import — no file imported yet.'))
        if not r['last_attempt']:
            return dict(status='Never checked', tone='info', detail='No check has run yet.')
        failing = bool(r['last_error']) and r['consecutive_failures'] > 0
        if failing and _robots_refused(r['last_error']):
            src = catalogue.SOURCES.get(r['id'], {})
            why = 'robots.txt disallows automated access to this page' if 'robots.txt' in r['last_error'] else \
                'website shows an anti-bot browser check, which the application does not bypass'
            return dict(status='Unavailable', tone='warn',
                        detail=f'The publisher’s {why}. Check it manually: {src.get("url", "")}')
        if not failing and not r['last_success']:
            return dict(status='Checking', tone='info', detail='The first check is running.')
        if r['last_success']:
            age = datetime.now(timezone.utc) - _utc(r['last_success'])
            stale = age > timedelta(minutes=2 * r['interval_minutes'])
            hrs = age.total_seconds() / 3600
            ago = f'{int(age.total_seconds() // 60)} min ago' if hrs < 1 else f'{hrs:.1f} h ago' if hrs < 48 else f'{hrs / 24:.0f} days ago'
        if failing:
            base = f'Latest attempt failed: {r["last_error"]}.'
            return dict(status='Failing', tone='bad',
                        detail=base + (f' Showing the last successful data from {ago}.' if r['last_success'] else ' No data has ever been retrieved.'))
        if stale:
            return dict(status='Stale', tone='warn', detail=f'Last successful check {ago} — older than twice the refresh interval.')
        return dict(status='Fresh', tone='ok', detail=f'Last successful check {ago}.')

    def sources(self):
        out = []
        for r in self.db.query('SELECT * FROM news_sources ORDER BY id DESC'):
            if r['id'] not in catalogue.SOURCES:
                continue
            cat = catalogue.SOURCES[r['id']]
            items = self.db.one('SELECT COUNT(*) n FROM news_items WHERE source_id=?', (r['id'],))['n']
            out.append(dict(
                {k: v for k, v in cat.items() if k != 'kind'}, enabled=bool(r['enabled']), interval_minutes=r['interval_minutes'],
                last_attempt=r['last_attempt'], last_success=r['last_success'], last_error=r['last_error'],
                consecutive_failures=r['consecutive_failures'], initial_import_done=bool(r['initial_import_done']),
                last_result=json.loads(r['last_result']) if r['last_result'] else None, items=items,
                covers_labels=[catalogue.CATEGORIES.get(c, c) for c in cat['covers']], freshness=self.freshness(r),
                authority_short=cat.get('short') or AUTH.AUTHORITIES.get(cat.get('authority', 'ofac'), {}).get('short'), channel_status=self.channel_status(r),
                channel_kind=cat['kind'], authorities=_authorities_of(cat)))
        return out

    @staticmethod
    def channel_status(r):
        if _kind(r['id']) == 'manual':
            return dict(label='Manual import — files you save from the website' + (' (last import ' + r['last_success'][:10] + ')' if r['last_success'] else ''),
                        tone='info', kind='manual')
        if not r['enabled']:
            return dict(label='Switched off', tone='', kind='off')
        err = r['last_error'] or ''
        if r['consecutive_failures'] and _robots_refused(err):
            why = 'the publisher’s robots.txt disallows automated access' if 'robots.txt' in err else 'the website shows an anti-bot browser check (not bypassed)'
            return dict(label=f'Unavailable — {why}. Check manually.', tone='warn', kind='unavailable')
        if r['consecutive_failures'] and not r['last_success']:
            return dict(label=f'Failing — never retrieved ({err[:120]})', tone='bad', kind='failing')   # a technical failure, not a refusal
        if r['consecutive_failures']:
            return dict(label='Failing — showing last successful data', tone='bad', kind='failing')
        if r['last_success']:
            return dict(label='Integrated — live-verified on this computer', tone='ok', kind='live')
        return dict(label='Integrated — not yet verified on this computer', tone='info', kind='unverified')

    def coverage(self):
        srcs = self.sources()
        out = []
        per_auth = {(r['source_id'], r['authority']): r['n'] for r in self.db.query(
            "SELECT source_id, COALESCE(authority,'ofac') authority, COUNT(*) n FROM news_items GROUP BY source_id, COALESCE(authority,'ofac')")}
        for key, a in AUTH.AUTHORITIES.items():
            mine = [s for s in srcs if key in s['authorities']]
            manual_ch = [s for s in mine if s['channel_kind'] == 'manual']
            ch = [s for s in mine if s['channel_kind'] != 'manual']
            live = [s for s in ch if s['channel_status']['kind'] == 'live']
            types = sorted({t for s in ch for t in s['covers'] if t in AUTH.DOC_TYPES} | ({'Sanctions list update', 'General licence', 'Final rule', 'Guidance', 'Enforcement'} if key == 'ofac' else set()),
                           key=AUTH.DOC_TYPES.index)
            last = max((s['last_success'] for s in ch if s['last_success']), default=None)
            kinds = {s['channel_status']['kind'] for s in ch}
            overall = ('Covered — live' if live and len(live) == len([s for s in ch if s['enabled']]) else
                       'Partly covered' if live else
                       'Unavailable — check manually' if kinds and kinds <= {'unavailable', 'off'} else 'Not yet verified')
            out.append(dict(key=key, name=a['name'], short=a['short'], jurisdiction=a['jurisdiction'], remit=a['remit'], website=a['website'],
                            channels=[dict(id=s['id'], name=s['name'], url=s.get('page_url') or s['url'], status=s['channel_status'], last_success=s['last_success'],
                                           last_error=s['last_error'], covers=s['covers'], access=s['access'], verified_how=s.get('verified_how', 'official site'),
                                           enabled=s['enabled'], items=per_auth.get((s['id'], key), 0) if len(s['authorities']) > 1 else s['items'],
                                           shared=len(s['authorities']) > 1, publisher=s.get('publisher')) for s in ch],
                            manual_import=[dict(id=s['id'], name=s['name'], items=s['items'], last_import=s['last_success'],
                                                folder=str(self.drop / a['short'])) for s in manual_ch],
                            manual=[dict(m, label='Manual — open the official page and search; not integrated') for m in a['manual']]
                            + [dict(name=l['name'], url=l['url'], label='Check by hand — added in Settings', custom_id=l['id']) for l in self.custom_links() if l['authority'] == key],
                            doc_types=types, last_success=last, overall=overall))
        return out

    def update_source(self, sid, enabled=None, interval_minutes=None):
        r = self._src_row(sid)
        en = r['enabled'] if enabled is None else int(bool(enabled))
        iv = r['interval_minutes'] if interval_minutes is None else int(interval_minutes)
        if not 15 <= iv <= 7 * 24 * 60:
            raise NewsError('Refresh interval must be between 15 minutes and 7 days.')
        with self.db.tx() as c:
            c.execute('UPDATE news_sources SET enabled=?, interval_minutes=? WHERE id=?', (en, iv, sid))
            self.db.audit('news.source_updated', None, {'source': sid, 'enabled': bool(en), 'interval_minutes': iv,
                                                        'before': {'enabled': bool(r['enabled']), 'interval_minutes': r['interval_minutes']}}, conn=c)
        return next(s for s in self.sources() if s['id'] == sid)

    def due_sources(self):
        out = []
        for r in self.db.query('SELECT * FROM news_sources WHERE enabled=1'):
            if r['id'] not in catalogue.SOURCES or _kind(r['id']) == 'manual':
                continue
            last = _utc(r['last_attempt'])
            wait = r['interval_minutes']
            if r['consecutive_failures'] and _robots_refused(r['last_error']):
                wait = max(wait, 24 * 60)        # the publisher said no: ask again once a day (robots.txt may change)
            elif r['consecutive_failures']:
                wait = min(wait, 15 * 2 ** (r['consecutive_failures'] - 1))   # retry sooner after a failure, with back-off
            if not last or datetime.now(timezone.utc) - last >= timedelta(minutes=wait):
                out.append(r['id'])
        return out

    # ------------------------------------------------------------------ refresh
    def refresh(self, sid, actor=None, progress=None):
        r = self._src_row(sid)
        if not r['enabled']:
            raise NewsError('This source is switched off in the source catalogue.')
        if _kind(sid) == 'manual':
            raise NewsError('This is a manual channel — import a saved page, PDF or email for it instead.')
        lock = self._locks[sid]
        if not lock.acquire(blocking=False):
            raise NewsError('A refresh of this source is already running.')
        try:
            return self._refresh(sid, r, actor or self.me(), progress or (lambda *a, **k: None))
        finally:
            lock.release()

    def _refresh(self, sid, r, actor, progress):
        src = catalogue.SOURCES[sid]
        started = now()
        with self.db.tx() as c:
            c.execute('UPDATE news_sources SET last_attempt=? WHERE id=?', (started, sid))
        # A list change set only exists after a real change was observed, so it is never "historical".
        historical = not r['initial_import_done'] and src['kind'] != 'list_diff'
        self._post_save.pop(sid, None)
        self._extra.pop(sid, None)
        try:
            progress(f'Reading {src["name"]}…', 5)
            collected, warnings = self._collect(src, historical, progress)
        except Exception as e:  # noqa: BLE001 — any failure is recorded on the source and the previous data is kept
            self._post_save.pop(sid, None)
            msg = (str(e)[:300] or e.__class__.__name__).rstrip('. ')
            self._record_failure(sid, started, msg, actor)
            raise NewsError(f'{src["name"]}: {msg}. The last successful data is still shown.') from e
        counts = dict(new=0, historical=0, amended=0, completed=0, unchanged=0)
        try:
            with self.db.tx() as c:
                for listing, content in collected:
                    counts[self._upsert(c, sid, listing, content, historical, actor)] += 1
                result = dict(status='ok', at=now(), warnings=warnings, initial_import=historical, **counts,
                              bulk=counts['new'] > 20, **self._extra.pop(sid, {}))
                c.execute('UPDATE news_sources SET last_success=?, last_error=NULL, consecutive_failures=0, initial_import_done=1, last_result=? WHERE id=?',
                          (result['at'], json.dumps(result), sid))
                self.db.audit('news.source_refreshed', None, {'source': sid, **counts, 'initial_import': historical}, actor=actor, conn=c)
        except Exception as e:  # noqa: BLE001 — saving failed: nothing was half-written (one transaction); record it on the source
            self._post_save.pop(sid, None)
            msg = f'Retrieved {len(collected)} notice(s) but could not save them: {str(e)[:250]}'.rstrip('. ')
            self._record_failure(sid, started, msg, actor)
            raise NewsError(f'{src["name"]}: {msg}. The last successful data is still shown.') from e
        after = self._post_save.pop(sid, None)
        if after:
            after()            # e.g. advance the I-SCAN reading position — only once the items are safely stored
        progress('Done', 100)
        return result

    def _record_failure(self, sid, started, msg, actor):
        with self.db.tx() as c:
            c.execute('UPDATE news_sources SET last_error=?, consecutive_failures=consecutive_failures+1, last_result=? WHERE id=?',
                      (msg, json.dumps(dict(status='failed', at=started, error=msg)), sid))
        try:
            self.db.audit('news.source_failed', None, {'source': sid, 'error': msg[:300]}, actor=actor)
        except Exception:  # noqa: BLE001 — the failure is already visible on the source
            pass

    def _get(self, src, url, accept, max_bytes=None):
        if max_bytes and self._real_fetch:
            return self.fetcher(url, src['allowed_hosts'], accept=accept, max_bytes=max_bytes)
        return self.fetcher(url, src['allowed_hosts'], accept=accept)

    def _collect(self, src, historical, progress):
        warnings = []
        if src['kind'] in ('rss', 'html_list'):
            return self._collect_regulator(src, historical, progress)
        if src['kind'] == 'iscan':
            return self._collect_iscan(src, historical, progress)
        if src['kind'] == 'esma_solr':
            return self._collect_esma(src, historical, progress)
        if src['kind'] == 'list_diff':
            return self._collect_listdiff(src, progress)
        if src['kind'] == 'fedreg_api':
            text, _ = self._get(src, parsers.fedreg_url(40 if historical else 20), 'application/json')
            return [(dict(external_id=i['external_id'], url=i['url'], title=i['title'], published=i['published'],
                          official_category=i['official_category']), i['content']) for i in parsers.parse_fedreg(text)], warnings
        # OFAC Recent Actions (HTML)
        listing = []
        for page in range(2 if historical else 1):
            text, _ = self._get(src, src['url'] + (f'?page={page}' if page else ''), 'text/html')
            try:
                found = parsers.parse_ofac_listing(text)
            except ValueError:
                if page == 0:
                    raise              # the first page must always contain notices — otherwise the layout changed
                break                  # a short archive simply ends here
            known_ids = {x['external_id'] for x in listing}
            listing += [x for x in found if x['external_id'] not in known_ids]
            if page == 0 and historical:
                self.sleep(POLITE_DELAY)
        known = {x['external_id']: x for x in self.db.query(
            'SELECT i.external_id, i.title, v.content FROM news_items i JOIN news_versions v ON v.item_id=i.id AND v.version=i.version WHERE i.source_id=?', (src['id'],))}
        cutoff = (date.today() - timedelta(days=RECENT_DAYS)).isoformat()
        out, budget = [], DETAIL_BUDGET
        for n, it in enumerate(listing):
            k = known.get(it['external_id'])
            prev = json.loads(k['content']) if k else None
            need = (k is None or not prev.get('detail_fetched') or (it.get('published') or '') >= cutoff or k['title'] != it['title'])
            if not need:
                continue
            notice = None
            if budget > 0:
                try:
                    html, final = self._get(src, it['url'], 'text/html')
                    notice = parsers.parse_ofac_notice(html, final)
                except Exception as e:  # noqa: BLE001
                    warnings.append(f'{it["external_id"]}: full text not retrieved ({str(e)[:120]}) — will retry next refresh')
                budget -= 1
                self.sleep(POLITE_DELAY)
            elif k is not None:
                continue      # keep the stored version; check it next time
            if notice is None and k is not None:
                continue      # never replace stored full text with listing-only data
            out.append((it, parsers.ofac_content(it, notice)))
            progress(f'Read {n + 1} of {len(listing)} notices', 10 + 85 * (n + 1) / max(1, len(listing)))
        if budget <= 0:
            warnings.append('Reading limit reached for this refresh; remaining notices will be read next time.')
        return out, warnings

    def _raw(self, src, url):
        """Bytes of a document (PDF) or page. Tests inject a text fetcher; real runs use fetch.fetch_raw."""
        if self.raw_fetcher:
            return self.raw_fetcher(url, src['allowed_hosts'], accept='application/pdf, text/html;q=0.9, */*;q=0.5', max_bytes=12_000_000)
        text, final = self._get(src, url, 'text/html')
        data = text.encode('latin-1', errors='replace') if text.startswith('%PDF-') else text.encode('utf-8')
        return data, 'application/pdf' if text.startswith('%PDF-') else 'text/html', final

    def _detail(self, src, url, pdf_budget):
        raw, ctype, final = self._raw(src, url)
        if 'pdf' in ctype or raw[:5] == b'%PDF-' or final.lower().endswith('.pdf'):
            if pdf_budget <= 0:
                return None, 0
            from ..ingestion import reader
            pages = reader.extract_pages(raw)
            blocks = [dict(location=f'p.{p.get("page", i + 1)}', text=(p.get('text') or '')[:8000]) for i, p in enumerate(pages[:20])]
            return dict(blocks=blocks, document=final, kind='pdf', pages=len(pages)), 1
        from .fetch import _decode
        html = _decode(raw, ctype)
        lines = enrich.page_text(html)
        docs = [l for l in re.findall(r'href="([^"]+\.pdf)"', html, flags=re.I)][:5]
        return dict(blocks=[dict(location='page', text='\n'.join(lines)[:20000])], document=final, kind='html',
                    links=[dict(text='Document', url=parsers.urljoin(final, d)) for d in docs]), 0

    def _reg_content(self, src, it, detail=None):
        blocks = []
        if it.get('summary'):
            blocks.append(dict(location='feed text' if src['kind'] == 'rss' else 'listing', text=it['summary']))
        if detail:
            blocks += detail['blocks']
        body = []
        for b in blocks:
            body += [l.strip() for l in re.split(r'\n+', b['text']) if len(l.strip()) > 2]
        found = enrich.extract_dates([(b['location'], b['text']) for b in blocks])
        published = it.get('published')
        fc = [c for c in it.get('categories', []) if c]
        return dict(
            url=it['url'], title=it['title'], published=published, official_category=', '.join(c for c in fc if c != 'Latest Publication') or src.get('section_doc_type'),
            feed_categories=fc, sections=[], summary=[], body_lines=body[:800], abstract=' '.join(body)[:400] if body else '',
            links=(detail or {}).get('links', []) + ([dict(text='Document', url=detail['document'])] if detail and detail['kind'] == 'pdf' else []),
            blocks=[dict(location=b['location'], text=b['text'][:6000]) for b in blocks[:20]],
            dates=dict(published=published, effective=found.get('effective', {}).get('value'),
                       consultation_closes=found.get('consultation_closes', {}).get('value'),
                       compliance_deadline=found.get('compliance_deadline', {}).get('value')),
            date_evidence=found, detail_fetched=src['kind'] == 'rss' or detail is not None,
            pages=(detail or {}).get('pages'))

    def _collect_regulator(self, src, historical, progress):
        warnings = []
        if src['kind'] == 'rss':
            text, _ = self._get(src, src['url'], 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8')
            items = enrich.parse_feed(text)
        elif src.get('fsca_entity'):
            text, _ = self._get(src, fsca.listing_url(src), 'application/json')
            items = fsca.parse_documents(text, src)
        else:
            text, final = self._get(src, src['url'], 'text/html')
            items = enrich.parse_rows(text, final, src['item_regex'], max_items=src.get('max_items', 40), take=src.get('take', 'first'),
                                      date_order=src.get('date_order')) if src.get('item_regex') else enrich.parse_listing(text, final, src['link_pattern'], scope=src.get('scope'), title_with_row=src.get('title_with_row', False),
                                         take=src.get('take', 'first'), date_order=src.get('date_order'), max_items=src.get('max_items', 40))
        known = {x['external_id']: json.loads(x['content']) for x in self.db.query(
            'SELECT i.external_id, v.content FROM news_items i JOIN news_versions v ON v.item_id=i.id AND v.version=i.version WHERE i.source_id=?', (src['id'],))}
        out, budget, pdfs = [], REG_DETAIL_BUDGET, PDF_BUDGET
        for n, it in enumerate(items):
            prev = known.get(it['external_id'])
            detail = None
            want = src['kind'] == 'html_list' and not historical and (prev is None or not prev.get('detail_fetched'))
            if want and budget > 0:
                try:
                    detail, used = self._detail(src, it['url'], pdfs)
                    pdfs -= used
                except Exception as e:  # noqa: BLE001
                    warnings.append(f'{it["title"][:60]}: document not read ({str(e)[:100]}) — will retry next refresh')
                budget -= 1
                self.sleep(POLITE_DELAY)
            if prev is not None and prev.get('detail_fetched') and detail is None and src['kind'] == 'html_list':
                continue      # keep the stored full text; the listing alone is not compared with it
            out.append((it, self._reg_content(src, it, detail)))
            progress(f'Read {n + 1} of {len(items)} publications', 10 + 85 * (n + 1) / max(1, len(items)))
        return out, warnings

    # ------------------------------------------------------------------ sanctions list changes (2.0)
    def _customers(self):
        """Open cases: (case ref, names to compare). Names are only compared in memory; nothing about customers is stored with updates."""
        out = []
        for r in self.db.query("SELECT ref, data FROM cases WHERE status != 'Closed'"):
            try:
                p = crypto.decrypt_json(r['data'])
            except Exception:  # noqa: BLE001
                continue
            names = [p.get('full_name')] + [x.strip() for x in re.split(r'[;,]', str(p.get('aliases') or '')) if x.strip()]
            out.append((r['ref'], [n for n in names if n]))
        return out

    def _customer_hits(self, entries):
        from ..identity import names as _names
        custs = self._customers()
        hits = []
        for e in entries:
            for ref, ns in custs:
                if _names.compare_names(ns, [e['name']])['key'] in ('exact', 'partial'):
                    hits.append(dict(case_ref=ref, listed_name=e['name'], uid=e['uid']))
        return hits

    def _collect_listdiff(self, src, progress):
        from ..screening import listdiff, sanctions
        key = src['list_key']
        progress(f'Checking the official {key} list…', 10)
        meta = (self.list_loader or (lambda d, k: sanctions.load(d, k)[1]))(self.data_dir, key)
        warnings = [f"The latest download failed ({meta['refresh_error'][:150]}); compared up to the last successful download."] if meta.get('refresh_error') else []
        h = listdiff.history(self.data_dir, key)
        if not h.get('baseline'):
            raise NewsError('The list has not been downloaded yet.')
        if not h['sets']:
            warnings.append(f"No change since the starting point (list of {h['baseline'].get('published') or 'unknown date'}, "
                            f"{h['baseline'].get('count')} entries). Changes appear after the next official update.")
        out = []
        label = sanctions.LISTS[key]['label']
        for cs in h['sets']:
            n = cs['counts']
            parts = [f"{n['added']} addition(s)" if n['added'] else '', f"{n['amended']} amendment(s)" if n['amended'] else '',
                     f"{n['removed']} removal(s)" if n['removed'] else '']
            title = f"{label}: " + ', '.join(p for p in parts if p)
            lines = []
            for kind, head in (('added', 'Added'), ('amended', 'Amended'), ('removed', 'Removed')):
                for e in cs.get(kind, []):
                    lines.append(f"{head}: {e['name']} — {e.get('kind') or ''} — {', '.join(e.get('programs') or []) or 'programme not stated'} [ref. {e['uid']}]"
                                 + (f" — changed: {', '.join(e['changed'])}" if e.get('changed') else ''))
                if n[kind] > len(cs.get(kind, [])):
                    lines.append(f"{head}: … and {n[kind] - len(cs.get(kind, []))} more — see the official list.")
            impact = self._customer_hits(cs.get('added', []) + cs.get('amended', []))
            if impact:
                lines.insert(0, 'POSSIBLE MATCH WITH OPEN CASES (name only — review each): ' + '; '.join(
                    f"{h_['case_ref']} ↔ {h_['listed_name']} [ref. {h_['uid']}]" for h_ in impact))
            published = (cs.get('published') or '')[:10] if re.match(r'\d{4}-\d{2}-\d{2}', cs.get('published') or '') else cs['retrieved_at'][:10]
            cats = [c for c, k in (('additions', 'added'), ('amendments', 'amended'), ('removals', 'removed')) if n[k]]
            content = dict(url=src['url'], title=title, published=published, official_category='Sanctions list update', feed_categories=[],
                           sections=[], summary=lines[:40], body_lines=lines[:900], abstract='',
                           links=[dict(text='Official list page', url=src['url'])],
                           blocks=[dict(location='official list comparison', text='\n'.join(lines)[:6000])],
                           dates=dict(published=published, effective=None, consultation_closes=None, compliance_deadline=None),
                           date_evidence={}, detail_fetched=True, categories=cats, customer_matches=impact,
                           list_comparison=dict(list=key, previous_published=cs.get('previous_published'), published=cs.get('published'),
                                                retrieved_at=cs['retrieved_at'], counts=n))
            out.append((dict(external_id=f"{key}-{cs['id']}", url=src['url'], title=title, published=published), content))
        progress('Done', 95)
        return out, warnings

    # ------------------------------------------------------------------ IOSCO I-SCAN and ESMA registers
    def _collect_iscan(self, src, historical, progress):
        warnings = []
        text, _ = self._get(src, src['url'], 'application/xml, text/xml;q=0.9, */*;q=0.5', max_bytes=25_000_000)
        kind, val = registers.sitemap(text)
        ids = {}
        if kind == 'index':
            for child in val[:ISCAN_MAX_SITEMAPS]:
                self.sleep(POLITE_DELAY)
                t, _ = self._get(src, child, 'application/xml, text/xml;q=0.9, */*;q=0.5', max_bytes=25_000_000)
                k2, v2 = registers.sitemap(t)
                if k2 == 'urls':
                    ids.update(v2)
        else:
            ids = val
        if not ids:
            raise fetch.FetchError('The I-SCAN sitemap lists no warning pages')
        cursor = self.db.get_setting('news_iscan_cursor', None)
        ordered = sorted(ids)
        newer = ordered[-ISCAN_INITIAL:] if (cursor is None or historical) else [i for i in ordered if i > cursor]
        todo = newer[:ISCAN_BUDGET] if not (cursor is None or historical) else newer
        # warnings of our regulators that I-SCAN shows as updated since we read them
        stored = {r['external_id']: r for r in self.db.query(
            "SELECT i.external_id, v.content FROM news_items i JOIN news_versions v ON v.item_id=i.id AND v.version=i.version WHERE i.source_id=?", (src['id'],))}
        refresh = []
        for ext, r in stored.items():
            wid = int(ext.split(':', 1)[1]) if ext.split(':', 1)[1].isdigit() else None
            lm = ids.get(wid)
            known = (json.loads(r['content']).get('iscan') or {}).get('last_updated')
            if wid and lm and known and lm > known:
                refresh.append(wid)
        out, stats, last_done = [], dict(checked=0, matched=0, other_regulators=0, withdrawn=0), None
        shorts = {k: AUTH.AUTHORITIES[k]['short'] for k in src['authorities']}
        for n, wid in enumerate(todo + [w for w in refresh[:20] if w not in todo]):
            url = f'https://{registers.ISCAN_HOST}/i-scan/?id={wid}'
            try:
                html, _ = self._get(src, url, 'text/html')
                w = registers.parse_iscan_warning(html, url)
            except fetch.FetchError as e:
                if 'HTTP 404' in str(e) or 'HTTP 410' in str(e):
                    w = None
                else:
                    warnings.append(f'Warning {wid}: not read ({str(e)[:100]}) — continues from here next check')
                    break
            except ValueError as e:
                warnings.append(str(e)[:160])
                break
            stats['checked'] += 1
            if wid in todo:
                last_done = wid
            if w is None:
                stats['withdrawn'] += 1
            else:
                key = registers.iscan_authority(w['nca'])
                if key in shorts:
                    stats['matched'] += 1
                    it, detail = registers.iscan_item(w, url, shorts[key])
                    content = self._reg_content(src, it, detail)
                    content.update(authority=key, iscan={k: w.get(k) for k in ('warning_id', 'nca', 'nca_date', 'iosco_date', 'last_updated', 'nca_url', 'category', 'product')})
                    out.append((it, content))
                else:
                    stats['other_regulators'] += 1
            progress(f'Read {n + 1} of {len(todo)} new I-SCAN warnings', 10 + 85 * (n + 1) / max(1, len(todo)))
            self.sleep(POLITE_DELAY)
        backlog = len([i for i in newer if last_done is None or i > last_done])
        if backlog:
            warnings.append(f'{backlog} newer I-SCAN warning(s) still to read — they are read on the next checks.')
        if last_done is not None:
            self._post_save[src['id']] = lambda v=max(last_done, cursor or 0): self.db.set_setting('news_iscan_cursor', v)
        self._extra[src['id']] = dict(iscan=dict(stats, backlog=backlog, newest_listed=ordered[-1]))
        return out, warnings

    def _collect_esma(self, src, historical, progress):
        warnings, mine, used = [], [], None
        for params in registers.ESMA_QUERIES[src['core']]:
            url = src['url'] + '?' + urlencode(dict(params, wt='json'))
            try:
                text, _ = self._get(src, url, 'application/json', max_bytes=20_000_000)
            except fetch.FetchError as e:
                if 'HTTP 400' in str(e):
                    continue                    # the register refused this query form — try the next documented form
                raise
            docs = registers.solr_docs(text)
            mine = [d for d in docs if registers.esma_is_cysec(src['core'], d)]
            if mine:
                used = params['q']
                break
            self.sleep(POLITE_DELAY)
        if not mine:
            raise fetch.FetchError('ESMA answered, but none of the documented queries returned Cyprus records — the query needs '
                                   'adjusting (run PROBE_SOURCES and send the result)')
        built = []
        for d in mine:
            it, detail, _ = registers.esma_item(src['core'], d)
            built.append((it, detail))
        built.sort(key=lambda x: x[0].get('published') or '', reverse=True)
        out = []
        for it, detail in built[:60 if historical else 150]:
            content = self._reg_content(src, it, detail)
            out.append((it, content))
        progress(f'{len(out)} Cyprus record(s) from ESMA', 95)
        self._extra[src['id']] = dict(esma=dict(query=used, records=len(mine)))
        return out, warnings

    # ------------------------------------------------------------------ manual import and drop folder
    def _prepare_drop_folder(self):
        try:
            self.drop.mkdir(parents=True, exist_ok=True)
            for k, a in AUTH.AUTHORITIES.items():
                if k != 'ofac':
                    (self.drop / a['short']).mkdir(exist_ok=True)
            for sub in ('_imported', '_failed'):
                (self.drop / sub).mkdir(exist_ok=True)
            readme = self.drop / 'README.txt'
            if not readme.exists():
                readme.write_text(
                    'AML Intelligence — regulator import folder\r\n\r\n'
                    'Save a regulator page (Ctrl+S in your browser: .html or single-file .mhtml), a PDF, or an email (.eml) into the folder\r\n'
                    'named after the regulator. The application imports it within a minute and moves it to _imported.\r\n'
                    'Files it cannot read go to _failed with a .reason.txt file explaining why.\r\n'
                    'Use this for regulators whose websites do not allow automated reading (e.g. CySEC, FSC Mauritius).\r\n', encoding='utf-8')
        except OSError:
            pass                                  # read-only location: manual upload in the application still works

    def drop_info(self):
        pending = sum(1 for p in self._drop_candidates()) if self.drop.exists() else 0
        return dict(path=str(self.drop), pending=pending, last_scan=self.db.get_setting('news_drop_last_scan', None),
                    folders={k: str(self.drop / a['short']) for k, a in AUTH.AUTHORITIES.items() if k != 'ofac'})

    def _drop_candidates(self):
        by_folder = {a['short'].lower(): k for k, a in AUTH.AUTHORITIES.items() if k != 'ofac'}
        for p in sorted(self.drop.rglob('*')):
            rel = p.relative_to(self.drop).parts
            if not p.is_file() or rel[0] in ('_imported', '_failed') or len(rel) > 2 or manual.SKIP.search(p.name):
                continue
            yield p, (by_folder.get(rel[0].lower()) if len(rel) == 2 else None)

    def scan_drop_folder(self, actor=None):
        """Import every settled file in the drop folder; move it to _imported or _failed (with the reason)."""
        done = dict(imported=[], failed=[])
        if not self.drop.exists():
            return done
        stamp = datetime.now(timezone.utc).strftime('%Y-%m-%d')
        for path, authority in list(self._drop_candidates()):
            try:
                if time.time() - path.stat().st_mtime < DROP_SETTLE_SECONDS:
                    continue                      # still being written
                data = path.read_bytes()
            except OSError:
                continue
            try:
                r = self.import_file(path.name, data, authority=authority, actor=actor or 'drop folder', via='drop folder')
                dest = self._unique(self.drop / '_imported' / stamp / path.name)
                done['imported'].append(dict(file=path.name, authority=r['authority'], new=r['new'], historical=r['historical'], unchanged=r['unchanged']))
            except (NewsError, manual.ImportRefused) as e:
                dest = self._unique(self.drop / '_failed' / path.name)
                done['failed'].append(dict(file=path.name, reason=str(e)))
                try:
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    dest.with_name(dest.name + '.reason.txt').write_text(str(e), encoding='utf-8')
                except OSError:
                    pass
            try:
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.move(str(path), str(dest))
            except OSError:
                pass
        if done['imported'] or done['failed']:
            self.db.set_setting('news_drop_last_scan', dict(at=now(), **{k: len(v) for k, v in done.items()}, failed_files=done['failed'][-5:]))
        return done

    @staticmethod
    def _unique(p):
        if not p.exists():
            return p
        for i in range(2, 1000):
            q = p.with_name(f'{p.stem} ({i}){p.suffix}')
            if not q.exists():
                return q
        return p.with_name(f'{p.stem}-{uuid.uuid4().hex[:6]}{p.suffix}')

    def import_file(self, filename, data, authority=None, url='', title='', published='', mode='auto', actor=None, via='upload'):
        """Read a saved page, PDF or email for one of our regulators and add its publication(s) to the inbox."""
        filename = re.sub(r'[\\/]+', '_', (filename or 'file').strip())[:200]
        try:
            f = manual.read(filename, data)
        except manual.ImportRefused as e:
            raise NewsError(str(e)) from e
        url, title, published = (url or '').strip()[:500], (title or '').strip()[:300], (published or '').strip()[:10]
        if url and not re.match(r'^https://', url):
            raise NewsError('The official link must start with https://')
        if published and not re.match(r'^\d{4}-\d{2}-\d{2}$', published):
            raise NewsError('Publication date must be a date (YYYY-MM-DD).')
        if mode not in ('auto', 'new', 'historical'):
            raise NewsError('Unknown import mode.')
        detected = manual.authority_for([u for u in [url, f['url']] if u] + f['links'][:200], f['sender'])
        authority = authority or detected
        if authority not in AUTH.AUTHORITIES or authority == 'ofac':
            raise NewsError('Choose the regulator this file belongs to (it could not be recognised from the file).')
        sid = f'manual_{authority}'
        src = catalogue.SOURCES[sid]
        actor = actor or self.me()
        src_row = self._src_row(sid)
        provenance = dict(file=filename, sha256=f['sha256'], kind=f['kind'], via=via, imported_by=actor, imported_at=now(),
                          saved_from=f['url'], email_from=f['sender'] or None, email_date=f['email_date'])
        listing = self._manual_listing(authority, f) if f['html'] and not title else []
        collected = []
        if len(listing) >= 2:
            historical = mode == 'historical' or (mode == 'auto' and not src_row['initial_import_done'])
            for it, chan in listing:
                content = self._reg_content(src, it, None)
                content.update(manual_import=provenance, section_doc_type=chan.get('section_doc_type'), detail_fetched=False)
                collected.append((it, content))
            shape = f'listing page ({len(listing)} publications)'
        else:
            historical = mode == 'historical'
            blocks, pages, links = [], None, []
            if f['kind'] == 'pdf' or f['attachments']:
                from ..ingestion import reader
                for name, pdf in ([(filename, f['pdf'])] if f['pdf'] else []) + f['attachments']:
                    try:
                        pp = reader.extract_pages(pdf)
                    except Exception as e:  # noqa: BLE001 — unreadable PDF: say so instead of importing nothing silently
                        raise NewsError(f'“{name}” could not be read as a PDF ({str(e)[:120]}).') from e
                    pages = (pages or 0) + len(pp)
                    blocks += [dict(location=(f'{name} p.' if f['attachments'] else 'p.') + str(p.get('page', i + 1)), text=(p.get('text') or '')[:8000])
                               for i, p in enumerate(pp[:20])]
            if f['html']:
                blocks.insert(0, dict(location='saved page', text='\n'.join(enrich.page_text(f['html']))[:20000]))
            if f['text']:
                blocks.insert(0, dict(location='email', text=f['text'][:20000]))
            if not any((b['text'] or '').strip() for b in blocks):
                raise NewsError(f'No readable text was found in “{filename}” (a scanned image? use the PDF reader in Screening Report Analysis first).')
            official = url or f['url'] or next((l for l in f['links'] if manual.authority_for([l]) == authority), None)
            if not title:
                first = next((l.strip() for b in blocks if b['location'] != 'email' for l in b['text'].splitlines() if len(l.strip()) > 8), '')
                title = f['title'] or first[:200] or filename
            it = dict(external_id=official or f'file:{f["sha256"][:32]}', url=official or src['url'], title=title, published=published or None)
            links = [dict(text='Official page', url=official)] if official else []
            content = self._reg_content(src, it, dict(blocks=blocks, document=official or src['url'], kind='html', links=links, pages=pages))
            content.update(manual_import=provenance, detail_fetched=True)
            collected.append((it, content))
            shape = {'pdf': 'PDF document', 'eml': 'email', 'html': 'saved page', 'mhtml': 'saved page'}[f['kind']]
        counts = dict(new=0, historical=0, amended=0, completed=0, unchanged=0)
        ids = []
        with self._import_lock, self.db.tx() as c:
            for it, content in collected:
                content['authority'] = authority
                counts[self._upsert(c, sid, it, content, historical, actor)] += 1
                row = c.execute('SELECT id FROM news_items WHERE source_id=? AND external_id=?', (sid, it['external_id'])).fetchone()
                ids.append(row['id'] if hasattr(row, 'keys') else row[0])
            result = dict(status='ok', at=now(), file=filename, shape=shape, initial_import=historical, **counts)
            c.execute('UPDATE news_sources SET last_attempt=?, last_success=?, last_error=NULL, consecutive_failures=0, initial_import_done=1, last_result=? WHERE id=?',
                      (result['at'], result['at'], json.dumps(result), sid))
            self.db.audit('news.manual_import', None, {'source': sid, 'file': filename, 'sha256': f['sha256'], 'kind': f['kind'], 'via': via,
                                                       'authority_detected': detected, **counts}, actor=actor, conn=c)
        if len(collected) == 1 and counts['new'] + counts['historical'] + counts['amended']:
            try:
                self.add_evidence(ids[0], note=f'Original file imported ({via})', filename=filename, data=data)
            except NewsError:
                pass
        return dict(result, authority=authority, authority_short=AUTH.AUTHORITIES[authority]['short'], item_ids=ids)

    def _manual_listing(self, authority, f):
        """If a saved page is one of the authority's listing pages, read its publications with that channel's rules."""
        chans = [s for s in catalogue.SOURCES.values() if s.get('authority') == authority and s['kind'] == 'html_list']
        here = (f['url'] or '').split('#')[0].rstrip('/')
        chans.sort(key=lambda s: 0 if here and s['url'].rstrip('/') == here else 1)
        best = []
        for s in chans:
            base = f['url'] or s['url']
            try:
                found = (enrich.parse_rows(f['html'], base, s['item_regex'], max_items=s.get('max_items', 40), take=s.get('take', 'first'),
                                           date_order=s.get('date_order')) if s.get('item_regex') else
                         enrich.parse_listing(f['html'], base, s['link_pattern'], scope=s.get('scope'), title_with_row=s.get('title_with_row', False),
                                              take=s.get('take', 'first'), date_order=s.get('date_order'), max_items=s.get('max_items', 40)))
            except Exception:  # noqa: BLE001 — not this channel's layout
                continue
            if len(found) > len(best):
                best = [(it, s) for it in found]
            if here and s['url'].rstrip('/') == here and found:
                break
        return best

    def _upsert(self, c, sid, it, content, historical, actor):
        authority = catalogue.SOURCES.get(sid, {}).get('authority', 'ofac')
        if content.get('categories'):
            cats = content['categories']          # set by the source itself (e.g. list changes: additions / removals / amendments)
        elif authority == 'ofac':
            cats = catalogue.classify(content['title'], content.get('official_category') or '',
                                                                   [s['heading'] for s in content.get('sections', [])] + content.get('summary', []))
        else:
            cats = []
        content['categories'] = cats
        h = parsers.content_hash(content)
        ts = now()
        row = c.execute('SELECT * FROM news_items WHERE source_id=? AND external_id=?', (sid, it['external_id'])).fetchone()
        x = self._context(sid, content, cats)
        content['classification'] = dict(doc_type=x['doc_type'], binding=x['binding'], reason=x['doc_type_reason'])
        if x['doc_type'] == 'Consultation':
            # A proposal sets no legal dates: keep any stated dates only as "proposed", never as effective date or deadline.
            ev = content.get('date_evidence') or {}
            proposed = {k: ev.pop(k) for k in ('effective', 'compliance_deadline') if k in ev}
            if proposed:
                content['proposed_dates'] = proposed
            if content.get('dates'):
                content['dates']['effective'] = content['dates']['compliance_deadline'] = None
        enr = (x['authority'], x['doc_type'], x['doc_type_reason'], x['binding'], json.dumps(x['tags']),
               json.dumps(x['reference']) if x['reference'] else None, json.dumps(x['watch']), json.dumps(x['impact']))
        if row is None:
            status = 'Historical' if historical else 'New'
            cur = c.execute('''INSERT INTO news_items(source_id, external_id, url, title, published, official_category, categories, priority,
                               priority_reason, version, historical, review_status, first_seen, updated_at,
                               authority, doc_type, doc_type_reason, binding, tags, reference, watch, impact) VALUES(?,?,?,?,?,?,?,?,?,1,?,?,?,?,?,?,?,?,?,?,?,?)''',
                            (sid, it['external_id'], it['url'], content['title'], content.get('published'), content.get('official_category'),
                             json.dumps(cats), x['priority'], x['priority_reason'], int(historical), status, ts, ts, *enr))
            iid = cur.lastrowid
            c.execute('INSERT INTO news_versions(item_id, version, content_hash, fetched_at, content) VALUES(?,?,?,?,?)',
                      (iid, 1, h, ts, json.dumps(content, ensure_ascii=False)))
            self._event(c, iid, 'imported_historical' if historical else 'published', actor,
                        dict(version=1, note='Initial import — labelled historical, no notification.' if historical else 'New publication.'))
            return 'historical' if historical else 'new'
        last = c.execute('SELECT * FROM news_versions WHERE item_id=? ORDER BY version DESC LIMIT 1', (row['id'],)).fetchone()
        if last['content_hash'] == h:
            return 'unchanged'
        prev = json.loads(last['content'])
        v = row['version'] + 1
        c.execute('INSERT INTO news_versions(item_id, version, content_hash, fetched_at, content) VALUES(?,?,?,?,?)',
                  (row['id'], v, h, ts, json.dumps(content, ensure_ascii=False)))
        new_prio = (row['priority'], row['priority_reason']) if row['priority_overridden'] else (x['priority'], x['priority_reason'])
        enr_sql = 'authority=?, doc_type=?, doc_type_reason=?, binding=?, tags=?, reference=?, watch=?, impact=?'
        if not prev.get('detail_fetched'):
            c.execute(f'UPDATE news_items SET version=?, title=?, published=?, categories=?, priority=?, priority_reason=?, {enr_sql}, updated_at=? WHERE id=?',
                      (v, content['title'], content.get('published'), json.dumps(cats), *new_prio, *enr, ts, row['id']))
            self._event(c, row['id'], 'full_text_retrieved', actor, dict(version=v, note='Full text retrieved; not an amendment.'))
            return 'completed'
        status = row['review_status']
        new_status = status if status in ('New', 'Assigned') else ('Assigned' if row['owner'] else 'New')
        # Applicability decisions made on an earlier version must be confirmed again.
        ents = [dict(e, stale=True) if e.get('applicability') in ('Applies', 'Does not apply') else e for e in json.loads(row['entities'])]
        c.execute(f'''UPDATE news_items SET version=?, title=?, published=?, categories=?, priority=?, priority_reason=?, {enr_sql}, review_renewed=1,
                     review_status=?, historical=0, closure_proposed_by=NULL, entities=?, updated_at=? WHERE id=?''',
                  (v, content['title'], content.get('published'), json.dumps(cats), *new_prio, *enr, new_status, json.dumps(ents), ts, row['id']))
        self._event(c, row['id'], 'amended', actor, dict(from_version=v - 1, to_version=v, status_before=status, status_after=new_status,
                                                         note='The publisher changed or corrected this publication. Assessment reopened.'))
        self.db.audit('news.item_amended', None, {'item': row['id'], 'version': v, 'status_before': status, 'status_after': new_status},
                      actor=actor, conn=c)
        return 'amended'

    # ------------------------------------------------------------------ inbox
    def _event(self, c, iid, kind, actor, data):
        c.execute('INSERT INTO news_events(item_id, ts, actor, kind, data) VALUES(?,?,?,?,?)',
                  (iid, now(), actor, kind, crypto.encrypt_json(data)))

    def _row(self, iid):
        r = self.db.one('SELECT * FROM news_items WHERE id=?', (iid,))
        if not r:
            raise NewsError('News item not found')
        return r

    def _summary(self, r, read_version):
        today = date.today().isoformat()
        return dict(id=r['id'], source_id=r['source_id'], source=catalogue.SOURCES.get(r['source_id'], {}).get('name', r['source_id']),
                    external_id=r['external_id'], url=r['url'], title=r['title'], published=r['published'],
                    official_category=r['official_category'], categories=json.loads(r['categories']),
                    category_labels=[catalogue.CATEGORIES.get(x, x) for x in json.loads(r['categories'])],
                    priority=r['priority'], priority_meaning=catalogue.PRIORITY_MEANING.get(r['priority']), priority_reason=r['priority_reason'],
                    priority_overridden=bool(r['priority_overridden']), version=r['version'], historical=bool(r['historical']),
                    review_status=r['review_status'], review_renewed=bool(r['review_renewed']), owner=r['owner'], due=r['due'],
                    overdue=bool(r['due'] and r['due'] < today and r['review_status'] != 'Closed'),
                    entities=json.loads(r['entities']), first_seen=r['first_seen'], updated_at=r['updated_at'],
                    unread=read_version is None or read_version < r['version'], read_version=read_version,
                    authority=r['authority'], authority_short=AUTH.AUTHORITIES.get(r['authority'] or '', {}).get('short', r['authority']),
                    jurisdiction=AUTH.AUTHORITIES.get(r['authority'] or '', {}).get('jurisdiction'),
                    doc_type=r['doc_type'], doc_type_reason=r['doc_type_reason'], binding=r['binding'],
                    tags=json.loads(r['tags'] or '[]'), reference=json.loads(r['reference']) if r['reference'] else None,
                    watch=json.loads(r['watch'] or '[]'), impact=json.loads(r['impact'] or '[]'),
                    needs_applicability=self._needs_applicability(r))

    @staticmethod
    def _needs_applicability(r):
        if r['review_status'] in ('Closed', 'Historical'):
            return False
        decided = {e['entity'].casefold() for e in json.loads(r['entities'] or '[]')
                   if e.get('applicability') in ('Applies', 'Does not apply') and not e.get('stale')}
        return any(i['entity'].casefold() not in decided for i in json.loads(r['impact'] or '[]'))

    def _where(self, view):
        me = self.me()
        today = date.today().isoformat()
        return {
            'new': ("i.historical=0 AND (r.version IS NULL OR r.version < i.version)", []),
            'mine': ("lower(i.owner)=lower(?) AND i.review_status NOT IN ('Closed','Historical')", [me]),
            'awaiting': ("i.review_status='Awaiting review'", []),
            'overdue': ("i.due IS NOT NULL AND i.due < ? AND i.review_status NOT IN ('Closed','Historical')", [today]),
            'applicability': ("i.review_status NOT IN ('Closed','Historical') AND i.impact != '[]'", []),
            'open': ("i.review_status NOT IN ('Closed','Historical')", []),
            'all': ("1=1", []),
            'historical': ("i.historical=1", []),
        }[view]

    SCOPES = {'ofac': "COALESCE(i.authority,'ofac')='ofac'", 'regulators': "COALESCE(i.authority,'ofac')!='ofac'"}

    def _scope(self, scope):
        if scope and scope not in self.SCOPES:
            raise NewsError('Unknown scope')
        return [self.SCOPES[scope]] if scope else []

    def list_items(self, view='new', source=None, date_from=None, date_to=None, priority=None, entity=None, owner=None, q=None, limit=300,
                   authority=None, doc_type=None, tag=None, watch=None, scope=None, jurisdiction=None, category=None):
        if view not in VIEWS:
            raise NewsError('Unknown view')
        where, args = self._where(view)
        sql = [where] + self._scope(scope)
        if source:
            sql.append('i.source_id=?'); args.append(source)
        if date_from:
            sql.append('i.published>=?'); args.append(date_from)
        if date_to:
            sql.append('i.published<=?'); args.append(date_to)
        if priority:
            sql.append('i.priority=?'); args.append(priority)
        if owner:
            sql.append('lower(i.owner)=lower(?)'); args.append(owner)
        if q:
            sql.append('lower(i.title) LIKE ?'); args.append(f'%{q.lower()}%')
        if authority:
            sql.append('i.authority=?'); args.append(authority)
        if jurisdiction:
            keys = [k for k, v in AUTH.AUTHORITIES.items() if v['jurisdiction'] == jurisdiction] or ['-']
            sql.append('COALESCE(i.authority,\'ofac\') IN (' + ','.join('?' * len(keys)) + ')'); args += keys
        if category:
            sql.append('i.categories LIKE ?'); args.append(f'%"{category}"%')
        if doc_type:
            sql.append('i.doc_type=?'); args.append(doc_type)
        if tag:
            sql.append('i.tags LIKE ?'); args.append(f'%"tag": "{tag}"%')
        if watch:
            sql.append("i.watch != '[]'")
        rows = self.db.query(f'''SELECT i.*, r.version AS read_version FROM news_items i
                                 LEFT JOIN news_reads r ON r.item_id=i.id AND r.reader=?
                                 WHERE {" AND ".join(sql)}
                                 ORDER BY CASE i.priority WHEN 'Critical' THEN 0 WHEN 'High' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END,
                                          i.published DESC, i.id DESC LIMIT ?''', (self.me(), *args, limit))
        items = [self._summary(r, r['read_version']) for r in rows]
        if view == 'applicability':
            items = [i for i in items if i['needs_applicability']]
        if entity:
            items = [i for i in items if any(e['entity'].casefold() == entity.casefold() for e in i['entities'] + i['impact'])]
        return items

    def counts(self, scope=None):
        out = {}
        sc = self._scope(scope)
        for v in VIEWS:
            where, args = self._where(v)
            out[v] = self.db.one(f'''SELECT COUNT(*) n FROM news_items i LEFT JOIN news_reads r ON r.item_id=i.id AND r.reader=?
                                     WHERE {" AND ".join([where] + sc)}''', (self.me(), *args))['n']
        out['applicability'] = sum(1 for r in self.db.query(
            "SELECT * FROM news_items i WHERE " + " AND ".join(["i.review_status NOT IN ('Closed','Historical') AND i.impact != '[]'"] + sc))
            if self._needs_applicability(r))
        out['critical_unread'] = self.db.one(f'''SELECT COUNT(*) n FROM news_items i LEFT JOIN news_reads r ON r.item_id=i.id AND r.reader=?
                                                WHERE {" AND ".join(["i.historical=0 AND i.priority='Critical' AND (r.version IS NULL OR r.version < i.version)"] + sc)}''',
                                             (self.me(),))['n']
        return out

    def authority_counts(self, view='new'):
        """Per authority: items in the chosen view, plus unread / open totals — for the regulator dropdown."""
        where, args = self._where(view)
        rows = self.db.query(f'''SELECT COALESCE(i.authority,'ofac') a, COUNT(*) n FROM news_items i
                                 LEFT JOIN news_reads r ON r.item_id=i.id AND r.reader=? WHERE {where} GROUP BY a''', (self.me(), *args))
        in_view = {r['a']: r['n'] for r in rows}
        totals = {r['a']: r['n'] for r in self.db.query("SELECT COALESCE(authority,'ofac') a, COUNT(*) n FROM news_items GROUP BY a")}
        return {k: dict(in_view=in_view.get(k, 0), total=totals.get(k, 0)) for k in AUTH.AUTHORITIES}

    def entity_summary(self):
        """Per configured entity: open items that may affect it, and how many still need an applicability decision."""
        out = []
        rows = self.db.query("SELECT * FROM news_items WHERE review_status NOT IN ('Closed','Historical')")
        for e in self.entities():
            name = e['name'].casefold()
            hits = [r for r in rows if any(x['entity'].casefold() == name for x in json.loads(r['impact'] or '[]') + json.loads(r['entities'] or '[]'))]
            pending = [r for r in hits if self._needs_applicability(r)]
            applies = [r for r in hits if any(x['entity'].casefold() == name and x.get('applicability') == 'Applies' and not x.get('stale')
                                              for x in json.loads(r['entities'] or '[]'))]
            out.append(dict(name=e['name'], regulator=e.get('regulator'), jurisdiction=e.get('jurisdiction'), open=len(hits),
                            to_confirm=len(pending), applies=len(applies)))
        return out

    def overview(self):
        srcs = self.sources()
        alerts = [dict(source=s['name'], source_id=s['id'], **s['freshness']) for s in srcs if s['enabled'] and s['freshness']['status'] in ('Failing', 'Stale')]
        unavailable = [dict(source=s['name'], source_id=s['id'], url=s['url']) for s in srcs if s['enabled'] and s['freshness']['status'] == 'Unavailable']
        return dict(me=self.me(), settings=self.settings(), sources=srcs, alerts=alerts, unavailable=unavailable, counts=self.counts(),
                    counts_by_scope={k: self.counts(k) for k in self.SCOPES}, entity_summary=self.entity_summary(), team=self.team(),
                    reviewers=[s['name'] for s in self.db.get_setting('supervisors', []) or []],
                    entities=self.entities(), priorities=catalogue.PRIORITIES, priority_meaning=catalogue.PRIORITY_MEANING,
                    categories=catalogue.CATEGORIES, statuses=STATUSES, closure_outcomes=CLOSURE_OUTCOMES, applicability=APPLICABILITY,
                    rules=self.rules(), watchlists=self.watchlists(), doc_types=AUTH.DOC_TYPES, binding=AUTH.BINDING,
                    tags=list(enrich.TAGS), authorities=[dict(key=k, short=v['short'], name=v['name'], jurisdiction=v['jurisdiction']) for k, v in AUTH.AUTHORITIES.items()],
                    jurisdictions=sorted({v['jurisdiction'] for v in AUTH.AUTHORITIES.values()}),
                    category_keys=list(catalogue.CATEGORIES), drop_folder=self.drop_info())

    def get_item(self, iid, version=None):
        r = self._row(iid)
        read = self.db.one('SELECT version FROM news_reads WHERE item_id=? AND reader=?', (iid, self.me()))
        out = self._summary(r, read['version'] if read else None)
        versions = self.db.query('SELECT version, content_hash, fetched_at, content FROM news_versions WHERE item_id=? ORDER BY version', (iid,))
        v = int(version or r['version'])
        cur = next((x for x in versions if x['version'] == v), versions[-1])
        content = json.loads(cur['content'])
        prev = next((json.loads(x['content']) for x in versions if x['version'] == cur['version'] - 1), None)
        out.update(
            versions=[dict(version=x['version'], fetched_at=x['fetched_at'], hash=x['content_hash'][:12],
                           detail_fetched=json.loads(x['content']).get('detail_fetched', True)) for x in versions],
            shown_version=cur['version'], content=content, diff=self._diff(prev, content) if prev else None,
            suggestions=self._suggestions(r),
            events=[dict(id=e['id'], ts=e['ts'], actor=e['actor'], kind=e['kind'], **crypto.decrypt_json(e['data']))
                    for e in self.db.query('SELECT * FROM news_events WHERE item_id=? ORDER BY id', (iid,))],
            evidence=[dict(id=e['id'], ts=e['ts'], actor=e['actor'], size=e['size'], sha256=e['sha256'], has_file=bool(e['stored_name']),
                           **crypto.decrypt_json(e['data'])) for e in self.db.query('SELECT * FROM news_evidence WHERE item_id=? ORDER BY id', (iid,))],
            actions=self._actions(r))
        return out

    @staticmethod
    def _suggestions(r):
        sug = catalogue.suggestions(json.loads(r['categories']))
        why, act = AUTH.DOC_SUGGESTIONS.get(r['doc_type'] or '', (None, None))
        if why and why not in sug['why'] and (r['authority'] != 'ofac' or not sug['why']):
            sug['why'].append(why)
            sug['actions'].append(act)
        return sug

    @staticmethod
    def _diff(prev, cur):
        a = [f'Title: {prev.get("title")}', f'Published: {prev.get("published")}'] + (prev.get('body_lines') or [])
        b = [f'Title: {cur.get("title")}', f'Published: {cur.get("published")}'] + (cur.get('body_lines') or [])
        lines = []
        for op in difflib.ndiff(a, b):
            if op[:2] in ('+ ', '- '):
                lines.append(dict(op='added' if op[0] == '+' else 'removed', text=op[2:]))
        return dict(changes=lines, added=sum(1 for x in lines if x['op'] == 'added'), removed=sum(1 for x in lines if x['op'] == 'removed'))

    def _actions(self, r):
        st = r['review_status']
        return dict(
            start_review=st == 'Historical',
            assign=st in ('New', 'Assigned'),
            propose_closure=st in ('New', 'Assigned'),
            review=st == 'Awaiting review',
            reopen=st == 'Closed',
            comment=True, evidence=True, priority=st != 'Closed', entities=True,
        )

    # ------------------------------------------------------------------ actions
    def _act(self, iid, kind, data, audit_detail, updates=None, actor=None):
        actor = actor or self.me()
        with self.db.tx() as c:
            if updates:
                keys = ', '.join(f'{k}=?' for k in updates)
                c.execute(f'UPDATE news_items SET {keys}, updated_at=? WHERE id=?', (*updates.values(), now(), iid))
            self._event(c, iid, kind, actor, data)
            self.db.audit(f'news.{kind}', None, {'item': iid, **audit_detail}, actor=actor, conn=c)
        return self.get_item(iid)

    @staticmethod
    def _reason(text, what='a reason', n=10):
        t = (text or '').strip()
        if len(t) < n:
            raise NewsError(f'Give {what} (at least {n} characters).')
        return t[:4000]

    def mark_read(self, iid, version=None):
        r = self._row(iid)
        v = int(version or r['version'])
        with self.db.tx() as c:
            c.execute('''INSERT INTO news_reads(item_id, reader, version, read_at) VALUES(?,?,?,?)
                         ON CONFLICT(item_id, reader) DO UPDATE SET version=MAX(version, excluded.version), read_at=excluded.read_at''',
                      (iid, self.me(), v, now()))
        return dict(ok=True)

    def mark_unread(self, iid):
        with self.db.tx() as c:
            c.execute('DELETE FROM news_reads WHERE item_id=? AND reader=?', (iid, self.me()))
        return dict(ok=True)

    def mark_all_read(self):
        with self.db.tx() as c:
            c.execute('''INSERT INTO news_reads(item_id, reader, version, read_at) SELECT id, ?, version, ? FROM news_items WHERE historical=0
                         ON CONFLICT(item_id, reader) DO UPDATE SET version=excluded.version, read_at=excluded.read_at''', (self.me(), now()))
            self.db.audit('news.marked_all_read', None, {}, conn=c)
        return self.counts()

    def start_review(self, iid):
        r = self._row(iid)
        if r['review_status'] != 'Historical':
            raise NewsError('Only historical items can be brought into review.')
        return self._act(iid, 'review_started', dict(note='Historical item brought into the review inbox.'),
                         {'status_before': 'Historical', 'status_after': 'New'}, dict(historical=0, review_status='New'))

    def assign(self, iid, owner, due=None, reason=''):
        r = self._row(iid)
        if r['review_status'] not in ('New', 'Assigned'):
            raise NewsError(f'Items that are “{r["review_status"]}” cannot be reassigned.')
        owner = ' '.join((owner or '').split())[:80]
        if not owner:
            raise NewsError('Choose an owner.')
        if owner.casefold() not in {m['name'].casefold() for m in self.team()}:
            raise NewsError('The owner must be a team member (Source catalogue → Team).')
        if due:
            try:
                date.fromisoformat(due)
            except ValueError as e:
                raise NewsError('Due date must be YYYY-MM-DD.') from e
        return self._act(iid, 'assigned', dict(owner=owner, due=due, reason=(reason or '').strip()[:1000],
                                               before=dict(owner=r['owner'], due=r['due'])),
                         {'owner_before': r['owner'], 'owner_after': owner, 'due_before': r['due'], 'due_after': due},
                         dict(owner=owner, due=due or None, review_status='Assigned'))

    def comment(self, iid, text):
        self._row(iid)
        return self._act(iid, 'comment', dict(text=self._reason(text, 'a comment', 2)), {})

    def add_evidence(self, iid, note='', url='', filename=None, data=None):
        self._row(iid)
        note, url = (note or '').strip()[:2000], (url or '').strip()[:500]
        if url and not re.match(r'^https?://', url):
            raise NewsError('Evidence links must start with http:// or https://')
        if not (note or url or data):
            raise NewsError('Add a note, a link or a file.')
        stored = sha = size = None
        if data:
            if len(data) > 25_000_000:
                raise NewsError('Evidence files are limited to 25 MB.')
            stored, sha, size = uuid.uuid4().hex + '.bin', hashlib.sha256(data).hexdigest(), len(data)
            (self.dir / stored).write_bytes(crypto.encrypt(data))
        meta = dict(note=note, url=url, filename=(filename or '')[:200] if data else None)
        with self.db.tx() as c:
            c.execute('INSERT INTO news_evidence(item_id, ts, actor, stored_name, sha256, size, data) VALUES(?,?,?,?,?,?,?)',
                      (iid, now(), self.me(), stored, sha, size, crypto.encrypt_json(meta)))
            self._event(c, iid, 'evidence_added', self.me(), dict(filename=meta['filename'], url=url, note=note[:200], sha256=sha))
            self.db.audit('news.evidence_added', None, {'item': iid, 'sha256': sha, 'has_file': bool(data), 'has_link': bool(url)}, conn=c)
        return self.get_item(iid)

    def evidence_file(self, iid, eid):
        e = self.db.one('SELECT * FROM news_evidence WHERE id=? AND item_id=?', (eid, iid))
        if not e or not e['stored_name']:
            raise NewsError('Evidence file not found')
        meta = crypto.decrypt_json(e['data'])
        return meta.get('filename') or 'evidence.bin', crypto.decrypt((self.dir / e['stored_name']).read_bytes())

    def set_priority(self, iid, priority, reason):
        r = self._row(iid)
        if priority not in catalogue.PRIORITIES:
            raise NewsError('Unknown priority')
        reason = self._reason(reason, 'the reason for the override')
        return self._act(iid, 'priority_overridden', dict(before=r['priority'], after=priority, reason=reason),
                         {'before': r['priority'], 'after': priority},
                         dict(priority=priority, priority_reason=f'Overridden by {self.me()}: {reason}', priority_overridden=1))

    def set_entity(self, iid, entity, applicability='Unconfirmed', reason='', supervisor=None, pin=None):
        r = self._row(iid)
        names = {e['name'].casefold(): e['name'] for e in self.entities()}
        if entity.casefold() not in names:
            raise NewsError('Unknown entity — add it under Source catalogue → Our entities first.')
        if applicability not in APPLICABILITY + ['Remove']:
            raise NewsError('Unknown applicability')
        actor = self.me()
        if applicability in ('Applies', 'Does not apply'):
            self._verify_reviewer(supervisor, pin, iid)        # a reviewer owns applicability decisions
            actor = supervisor
            reason = self._reason(reason, 'the reason for the applicability decision')
        ents = [e for e in json.loads(r['entities']) if e['entity'].casefold() != entity.casefold()]
        if applicability != 'Remove':
            ents.append(dict(entity=names[entity.casefold()], applicability=applicability, reason=(reason or '').strip()[:1000], by=actor, at=now(),
                             version=r['version']))
        return self._act(iid, 'entity_linked' if applicability != 'Remove' else 'entity_removed',
                         dict(entity=names[entity.casefold()], applicability=applicability, reason=(reason or '').strip()[:1000]),
                         {'entity': names[entity.casefold()], 'applicability': applicability}, dict(entities=json.dumps(ents)), actor=actor)

    def propose_closure(self, iid, outcome, reason):
        r = self._row(iid)
        if r['review_status'] not in ('New', 'Assigned'):
            raise NewsError('Only new or assigned items can be proposed for closure.')
        if outcome not in CLOSURE_OUTCOMES:
            raise NewsError('Choose a closure outcome.')
        reason = self._reason(reason, 'the closure reason')
        me = self.me()
        return self._act(iid, 'closure_proposed', dict(outcome=outcome, reason=reason),
                         {'status_before': r['review_status'], 'status_after': 'Awaiting review', 'outcome': outcome},
                         dict(review_status='Awaiting review', closure_proposed_by=me, owner=r['owner'] or me))

    def _verify_reviewer(self, supervisor, pin, iid):
        from ..services import Services
        supervisor = (supervisor or '').strip()
        fails = [t for t in _pin_failures.get(supervisor, []) if time.time() - t < 600]
        if len(fails) >= 5:
            raise NewsError('Too many incorrect PIN attempts. Try again in 10 minutes.')
        sup = next((x for x in self.db.get_setting('supervisors', []) or [] if x['name'] == supervisor), None)
        if not sup or not hmac.compare_digest(sup['hash'], Services._pin_hash(pin or '', sup['salt'])):
            _pin_failures[supervisor] = fails + [time.time()]
            self.db.audit('news.reviewer_pin_failed', None, {'item': iid})
            raise NewsError('Reviewer name or PIN is incorrect. Reviewers are the supervisors set up under Security.')
        _pin_failures.pop(supervisor, None)
        return supervisor

    def review(self, iid, supervisor, pin, outcome, comment=''):
        r = self._row(iid)
        if r['review_status'] != 'Awaiting review':
            raise NewsError('This item is not awaiting review.')
        if outcome not in ('Approved', 'Returned'):
            raise NewsError('Outcome must be Approved or Returned')
        supervisor = self._verify_reviewer(supervisor, pin, iid)
        if r['closure_proposed_by'] and supervisor.casefold() == r['closure_proposed_by'].casefold():
            raise NewsError('Four-eyes rule: the reviewer must be a different person from the one who proposed closure.')
        if outcome == 'Returned':
            comment = self._reason(comment, 'why the item is returned')
            upd = dict(review_status='Assigned', closure_proposed_by=None)
        else:
            upd = dict(review_status='Closed', review_renewed=0)
        return self._act(iid, 'review_' + outcome.lower(), dict(outcome=outcome, comment=(comment or '').strip()[:2000]),
                         {'status_before': 'Awaiting review', 'status_after': upd['review_status'], 'reviewer': supervisor}, upd, actor=supervisor)

    def reopen(self, iid, reason):
        r = self._row(iid)
        if r['review_status'] != 'Closed':
            raise NewsError('Only closed items can be reopened.')
        reason = self._reason(reason, 'the reason for reopening')
        st = 'Assigned' if r['owner'] else 'New'
        return self._act(iid, 'reopened', dict(reason=reason), {'status_before': 'Closed', 'status_after': st},
                         dict(review_status=st, review_renewed=1))


class NewsScheduler:
    """Refreshes due sources while the application is open. Never runs in offline mode or when switched off."""

    def __init__(self, news: NewsService, offline=lambda: False, tick=60, fatf=None):
        self.news, self.offline, self.tick, self.fatf = news, offline, tick, fatf
        self.stop = threading.Event()
        self.thread = None

    def start(self):
        if self.thread is None:
            self.thread = threading.Thread(target=self._run, name='aml-news-scheduler', daemon=True)
            self.thread.start()

    def run_once(self):
        s = self.news.settings()
        if not s['enabled']:
            return []
        done = []
        try:                       # local folder — scanned even when automatic checks are off or the computer is offline
            r = self.news.scan_drop_folder(actor='scheduler')
            if r['imported'] or r['failed']:
                done.append(('drop folder', f'{len(r["imported"])} imported, {len(r["failed"])} failed'))
        except Exception as e:  # noqa: BLE001 — never stop the scheduler
            done.append(('drop folder', str(e)[:120]))
        if not s['auto_refresh'] or self.offline():
            return done
        if self.fatf is not None:
            try:                   # FATF ratings file: picked up from the watched folder (Downloads by default) — no internet needed
                folder = self.news.db.get_setting('fatf_ratings_folder', None) or str(Path.home() / 'Downloads')
                for r in self.fatf.ratings.scan_folder(folder):
                    done.append(('fatf ratings', f'{r["file"]}: {r["status"]}'))
            except Exception as e:  # noqa: BLE001
                done.append(('fatf ratings', str(e)[:120]))
            try:                   # FATF Monitoring: once a day while the application is open (retries 2 hours after a failure)
                if self.fatf.due():
                    r = self.fatf.check(actor='scheduler')
                    done.append(('fatf', r['status']))
            except Exception as e:  # noqa: BLE001
                done.append(('fatf', str(e)[:120]))
        for sid in self.news.due_sources():
            try:
                self.news.refresh(sid, actor='scheduler')
                done.append((sid, 'ok'))
            except Exception as e:  # noqa: BLE001 — recorded on the source; retry later with back-off
                done.append((sid, str(e)[:120]))
        return done

    def _run(self):
        self.stop.wait(5)
        while not self.stop.is_set():
            self.run_once()
            self.stop.wait(self.tick)
