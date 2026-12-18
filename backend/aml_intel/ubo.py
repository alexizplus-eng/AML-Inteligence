"""UBO Check — beneficial ownership, separate from company screening.

One UBO check = one company. The analyst records the owners DECLARED by the client and fetches the owners shown on the
PUBLIC REGISTER (official APIs only, see ubo_registers). The check then:

* works out each person's effective share through company layers (registers give bands, e.g. 25–50 %, so ranges are kept);
* flags owners at or above the chosen threshold (25 % or 10 %, or any value), and persons with control other than shares;
* compares declaration and register: matches, differences (date of birth, nationality, share), declared-only, register-only;
* screens every owner (people and intermediate companies) against the official sanctions lists, locally; optional PEP and
  adverse-media research for people (sends names only, after the disclosure screen);
* records the analyst's review of every finding and the final sign-off, and produces its own PDF report.

Nothing is ever reported as "clear": an unchecked or failed source makes the check INCOMPLETE. All personal data is
stored in the encrypted ``data`` column; the audit trail receives identifiers, counts and sources only.
"""
import hashlib
import re
import uuid
from datetime import datetime

from . import ubo_registers as reg
from .identity import countries, dates, names
from .identity.normalize import normalize_name
from .security import crypto
from .services import Invalid, NotFound
from .storage.db import analyst, now

FINDING_STATUSES = ('Search snippet only', 'Original opened', 'Verified', 'False positive', 'Needs review')
OWNER_REVIEW = ('Not reviewed', 'Identity verified', 'Needs review', 'Escalated')
CONCLUSIONS = ('UBOs identified and verified', 'UBOs identified — further information requested from the client',
               'Discrepancy with the register — follow the firm’s discrepancy procedure', 'UBOs could not be identified — escalated')
CHECK_STATUSES = ('Draft', 'In review', 'Signed off')
MAX_OWNERS = 60
MIN_RATIONALE = 20
LIMITATIONS = [
    'Registers record ownership in bands (UK: 25–50 %, 50–75 %, 75 % and more); effective shares through layers are therefore ranges.',
    'The UK PSC register lists only holdings over 25 % and persons with other significant control; smaller holders are not on it.',
    'GLEIF parent records describe accounting consolidation between companies, not beneficial ownership by people.',
    'Registries without a free official API are searched manually by the analyst; the register side then depends on that search.',
    'Sanctions screening is name screening against the official lists stored on the server; zero results never mean clearance.',
    'Search results are leads until the analyst opens and verifies the original source.',
]


def _ts():
    return now()


def _clean(v, n=300):
    return ' '.join(str(v).split())[:n] if v not in (None, '') else None


def _pct(v):
    if v in (None, ''):
        return None
    try:
        f = float(str(v).replace('%', '').replace(',', '.').strip())
    except ValueError:
        raise Invalid('Share must be a number between 0 and 100.')
    if not 0 <= f <= 100:
        raise Invalid('Share must be a number between 0 and 100.')
    return round(f, 4)


def _country(v):
    if not v:
        return None
    return countries.to_code(v) or _clean(v, 60)


def fmt_range(r):
    if r is None:
        return 'unknown'
    lo, hi = r
    f = lambda x: f'{x:.2f}'.rstrip('0').rstrip('.')
    return f'{f(lo)} %' if abs(hi - lo) < 1e-9 else f'{f(lo)}–{f(hi)} %'


class UboService:
    def __init__(self, svc):
        self.svc, self.db = svc, svc.db

    # ------------------------------------------------------------------ storage
    def _next_ref(self, c):
        year = datetime.now().year
        r = c.execute("SELECT ref FROM ubo_checks WHERE ref LIKE ? ORDER BY id DESC LIMIT 1", (f'UBO-{year}-%',)).fetchone()
        n = int(r['ref'].rsplit('-', 1)[1]) + 1 if r else 1
        return f'UBO-{year}-{n:05d}'

    def _row(self, uid):
        r = self.db.one('SELECT * FROM ubo_checks WHERE id=?', (uid,))
        if not r:
            raise NotFound('UBO check not found')
        return r

    def _load(self, uid):
        r = self._row(uid)
        return r, crypto.decrypt_json(r['data'])

    def _save(self, uid, data, action, detail=None, status=None, conn=None):
        def write(c):
            c.execute('UPDATE ubo_checks SET data=?, updated_at=?' + (', status=?' if status else '') + ' WHERE id=?',
                      (crypto.encrypt_json(data), _ts(), *([status] if status else []), uid))
            self.db.audit(action, None, {'ubo_check': uid, **(detail or {})}, conn=c)
        if conn is not None:
            write(conn)
        else:
            with self.db.tx() as c:
                write(c)

    def _editable(self, row):
        if row['status'] == 'Signed off':
            raise Invalid('This UBO check is signed off. Re-open it first (the sign-off stays in the history).')

    # ------------------------------------------------------------------ checks
    def create(self, company, threshold=25, case_id=None, is_demo=False, declared=None):
        comp = self._company(company)
        thr = _pct(threshold)
        if not thr:
            raise Invalid('Choose an ownership threshold above 0 %.')
        if case_id is not None:
            case = self.svc.get_case(int(case_id))          # raises NotFound
            if case['subject_type'] != 'corporate':
                raise Invalid('Only a company case can be linked to a UBO check.')
        data = dict(company=comp, threshold=thr, declared=[], registry=None, screening={}, research={}, findings=[], reviews={},
                    signoff=None, history=[], simulated=bool(is_demo))
        ts = _ts()
        with self.db.tx() as c:
            ref = self._next_ref(c)
            cur = c.execute('INSERT INTO ubo_checks(ref,status,is_demo,case_id,created_at,updated_at,created_by,data) VALUES(?,?,?,?,?,?,?,?)',
                            (ref, 'Draft', int(is_demo), case_id, ts, ts, analyst(), crypto.encrypt_json(data)))
            uid = cur.lastrowid
            self.db.audit('ubo.created', case_id, {'ubo_check': uid, 'ref': ref, 'demo': bool(is_demo), 'linked_case': case_id}, conn=c)
        for o in declared or []:
            self.add_owner(uid, o)
        return dict(id=uid, ref=ref)

    @staticmethod
    def _company(c):
        c = c or {}
        name = _clean(c.get('name'), 200)
        if not name or len(normalize_name(name)) < 2:
            raise Invalid('Enter the company’s legal name.')
        lei = re.sub(r'\s', '', str(c.get('lei') or '')).upper() or None
        if lei and not re.fullmatch(r'[A-Z0-9]{20}', lei):
            raise Invalid('LEI must be 20 letters and digits.')
        j = str(c.get('jurisdiction') or '').strip().upper() or None
        return dict(name=name, jurisdiction=j, registration_number=_clean(c.get('registration_number'), 40), lei=lei)

    def update(self, uid, payload):
        row, d = self._load(uid)
        self._editable(row)
        changed = []
        if 'company' in payload:
            d['company'] = self._company(payload['company'])
            changed.append('company')
        if 'threshold' in payload:
            thr = _pct(payload['threshold'])
            if not thr:
                raise Invalid('Choose an ownership threshold above 0 %.')
            d['threshold'] = thr
            changed.append('threshold')
        case_id = row['case_id']
        if 'case_id' in payload:
            case_id = payload['case_id']
            if case_id is not None:
                case = self.svc.get_case(int(case_id))
                if case['subject_type'] != 'corporate':
                    raise Invalid('Only a company case can be linked to a UBO check.')
            with self.db.tx() as c:
                c.execute('UPDATE ubo_checks SET case_id=? WHERE id=?', (case_id, uid))
            changed.append('linked_case')
        self._save(uid, d, 'ubo.updated', {'fields': changed, 'linked_case': case_id})
        return self.get(uid)

    def delete(self, uid):
        self._row(uid)
        with self.db.tx() as c:
            c.execute('DELETE FROM ubo_checks WHERE id=?', (uid,))
            self.db.audit('ubo.deleted', None, {'ubo_check': uid}, conn=c)

    def list(self):
        out = []
        for r in self.db.query('SELECT * FROM ubo_checks ORDER BY updated_at DESC'):
            d = crypto.decrypt_json(r['data'])
            out.append(dict(id=r['id'], ref=r['ref'], status=r['status'], is_demo=bool(r['is_demo']), case_id=r['case_id'],
                            company=d['company'], owners_declared=len(d['declared']),
                            owners_register=len((d.get('registry') or {}).get('owners', [])), updated_at=r['updated_at'], created_by=r['created_by']))
        return out

    # ------------------------------------------------------------------ declared owners
    def _owner(self, o, existing):
        kind = 'company' if str(o.get('kind')) == 'company' else 'person'
        name = _clean(o.get('name'), 200)
        if not name or len(normalize_name(name)) < 2:
            raise Invalid('Enter the owner’s full name (or company name).')
        dob = _clean(o.get('dob'), 20) if kind == 'person' else None
        if dob and not dates.parse(dob).year:
            raise Invalid('Date of birth not readable — use YYYY-MM-DD, MM/YYYY or YYYY.')
        parent = o.get('parent') or None
        if parent:
            p = next((x for x in existing if x['id'] == parent), None)
            if not p or p['kind'] != 'company':
                raise Invalid('“Holds through” must be one of the declared companies.')
        return dict(kind=kind, name=name, dob=dob, nationality=_country(o.get('nationality')) if kind == 'person' else None,
                    residence=_country(o.get('residence')), share=_pct(o.get('share')), votes=_pct(o.get('votes')),
                    control=_clean(o.get('control'), 300), parent=parent,
                    registration_number=_clean(o.get('registration_number'), 40) if kind == 'company' else None,
                    jurisdiction=(str(o.get('jurisdiction') or '').strip().upper() or None) if kind == 'company' else None,
                    notes=_clean(o.get('notes'), 1000), source=_clean(o.get('source'), 200) or 'Declared by the client')

    def add_owner(self, uid, o):
        row, d = self._load(uid)
        self._editable(row)
        if len(d['declared']) >= MAX_OWNERS:
            raise Invalid(f'At most {MAX_OWNERS} owners per check.')
        owner = dict(self._owner(o, d['declared']), id='d' + uuid.uuid4().hex[:8], added_at=_ts(), added_by=analyst())
        d['declared'].append(owner)
        self._save(uid, d, 'ubo.owner_added', {'owner': owner['id'], 'kind': owner['kind']}, status='In review' if row['status'] == 'Draft' else None)
        return self.get(uid)

    def edit_owner(self, uid, oid, o):
        row, d = self._load(uid)
        self._editable(row)
        i = next((i for i, x in enumerate(d['declared']) if x['id'] == oid), None)
        if i is None:
            raise NotFound('Owner not found')
        others = [x for x in d['declared'] if x['id'] != oid]
        new = self._owner(o, others)
        if new['parent'] and self._creates_cycle(d['declared'], oid, new['parent']):
            raise Invalid('That would make the company own itself through its owners.')
        d['declared'][i] = dict(d['declared'][i], **new, edited_at=_ts(), edited_by=analyst())
        self._save(uid, d, 'ubo.owner_edited', {'owner': oid})
        return self.get(uid)

    @staticmethod
    def _creates_cycle(owners, oid, parent):
        by = {x['id']: x for x in owners}
        cur, hops = parent, 0
        while cur and hops < 50:
            if cur == oid:
                return True
            cur, hops = (by.get(cur) or {}).get('parent'), hops + 1
        return False

    def remove_owner(self, uid, oid):
        row, d = self._load(uid)
        self._editable(row)
        if not any(x['id'] == oid for x in d['declared']):
            raise NotFound('Owner not found')
        if any(x.get('parent') == oid for x in d['declared']):
            raise Invalid('Other owners hold through this company — change or remove them first.')
        d['declared'] = [x for x in d['declared'] if x['id'] != oid]
        self._save(uid, d, 'ubo.owner_removed', {'owner': oid})
        return self.get(uid)

    def import_from_case(self, uid):
        """Declared owners from the linked company case's profile (UBOs / shareholders fields: one per line or ';')."""
        row, d = self._load(uid)
        self._editable(row)
        if not row['case_id']:
            raise Invalid('Link a company case first.')
        p = self.svc.get_case(row['case_id'])['profile']
        added = 0
        for field in ('ubos', 'shareholders'):
            for part in re.split(r'[;\n]+', str(p.get(field) or '')):
                part = part.strip(' ,.-')
                if len(normalize_name(part)) < 2:
                    continue
                m = re.search(r'(\d{1,3}(?:[.,]\d+)?)\s*%', part)
                name = re.sub(r'\(?\s*\d{1,3}(?:[.,]\d+)?\s*%\s*\)?', '', part).strip(' ,()-')
                if not name or any(normalize_name(x['name']) == normalize_name(name) for x in d['declared']):
                    continue
                corp = bool(re.search(r'\b(ltd|limited|llc|inc|plc|gmbh|s\.?a\.?|b\.?v\.?|holdings?|corp|company)\b', name, re.I))
                d['declared'].append(dict(self._owner(dict(kind='company' if corp else 'person', name=name, share=m.group(1).replace(',', '.') if m else None,
                                                          source=f'Case profile — {field}'), d['declared']),
                                          id='d' + uuid.uuid4().hex[:8], added_at=_ts(), added_by=analyst()))
                added += 1
        self._save(uid, d, 'ubo.owners_imported_from_case', {'case': row['case_id'], 'added': added})
        return dict(added=added, check=self.get(uid))

    # ------------------------------------------------------------------ register
    def registry_plan(self, uid):
        _, d = self._load(uid)
        c = d['company']
        plan = []
        if d.get('simulated'):
            return plan                    # demonstration: the register is simulated, nothing is sent
        if c.get('jurisdiction') == 'GB' and reg.ch_number(c.get('registration_number')):
            plan.append(dict(source=reg.SOURCE_CH, hosts=['api.company-information.service.gov.uk'],
                             data=[dict(field='UK company number', value=reg.ch_number(c.get('registration_number')))]))
        if c.get('lei'):
            plan.append(dict(source=reg.SOURCE_GLEIF, hosts=['api.gleif.org'], data=[dict(field='LEI', value=c['lei'])]))
        return plan

    def fetch_registry(self, uid, ch_key, job=None, http=None):
        row, d = self._load(uid)
        self._editable(row)
        c = d['company']
        sources, owners, statements, company_seen = {}, [], [], None
        if d.get('simulated'):
            from .demo import ubo_demo
            snap = ubo_demo.register_snapshot()
            sources[reg.SOURCE_DEMO] = dict(status='Completed (SIMULATED)', message='Fictional register for the demonstration only.', retrieved_at=_ts(), url=None)
            owners, statements = snap['owners'], snap['statements']
        else:
            kw = dict(http=http) if http else {}
            if c.get('jurisdiction') == 'GB':
                job and job.source(reg.SOURCE_CH, 'Running')
                r = reg.companies_house(c.get('registration_number'), ch_key, **kw)
                sources[reg.SOURCE_CH] = {k: r.get(k) for k in ('status', 'message', 'retrieved_at', 'url', 'requests')}
                owners += r['owners']
                statements += r.get('statements', [])
                company_seen = r.get('company')
                job and job.source(reg.SOURCE_CH, r['status'], r['message'])
            if c.get('lei'):
                job and job.source(reg.SOURCE_GLEIF, 'Running')
                g = reg.gleif_parents(c['lei'], **kw)
                sources[reg.SOURCE_GLEIF] = {k: g.get(k) for k in ('status', 'message', 'retrieved_at', 'url')}
                owners += g['owners']
                job and job.source(reg.SOURCE_GLEIF, g['status'], g['message'])
            if c.get('jurisdiction') != 'GB':
                m = reg.manual_registry(c.get('jurisdiction'), c['name'], c.get('registration_number'))
                sources[reg.SOURCE_MANUAL] = dict(status=m['status'], message=m['message'], links=m.get('links', []), retrieved_at=None, url=None)
        d['registry'] = dict(fetched_at=_ts(), fetched_by=analyst(), sources=sources, owners=owners, statements=statements, company=company_seen)
        self._save(uid, d, 'ubo.register_fetched', {'sources': {k: v['status'] for k, v in sources.items()}, 'owners': len(owners),
                                                       'statements': len(statements)})
        return dict(sources={k: v['status'] for k, v in sources.items()}, owners=len(owners))

    def add_register_owner_manually(self, uid, o):
        """Owner the analyst found on a register without an API (manual search): stored on the register side, with its source."""
        row, d = self._load(uid)
        self._editable(row)
        src = _clean(o.get('source'), 300)
        if not src:
            raise Invalid('Say where you found this owner (registry name or link).')
        if not d.get('registry'):
            d['registry'] = dict(fetched_at=None, fetched_by=None, sources={}, owners=[], statements=[], company=None)
        base = self._owner(dict(o, parent=None), [])
        parent = o.get('parent') or None
        if parent and not any(x['rid'] == parent and x['kind'] == 'company' for x in d['registry']['owners']):
            raise Invalid('“Holds through” must be a company already on the register side.')
        share = base['share']
        d['registry']['owners'].append(dict(rid='m:' + uuid.uuid4().hex[:8], kind=base['kind'], name=base['name'], dob=base['dob'], nationality=base['nationality'],
                                            residence=base['residence'], share=[share, share] if share is not None else None,
                                            votes=[base['votes'], base['votes']] if base['votes'] is not None else None,
                                            control=[base['control']] if base['control'] else [], registration_number=base['registration_number'],
                                            jurisdiction=base['jurisdiction'], parent=parent, depth=0, source='Manual registry search — ' + src,
                                            url=src if src.startswith('https://') else None, retrieved_at=_ts(), entered_by=analyst(), layer_note=None))
        d['registry']['sources'].setdefault('Manual registry search (analyst)', dict(status='Completed (manual)', message='Owners entered by the analyst from the registry.',
                                                                                      retrieved_at=_ts(), url=None))
        self._save(uid, d, 'ubo.register_owner_entered', {'kind': base['kind']})
        return self.get(uid)

    def remove_register_owner(self, uid, rid):
        row, d = self._load(uid)
        self._editable(row)
        owners = (d.get('registry') or {}).get('owners', [])
        o = next((x for x in owners if x['rid'] == rid), None)
        if not o or not rid.startswith('m:'):
            raise Invalid('Only owners you entered by hand can be removed; register records are kept as retrieved.')
        if any(x.get('parent') == rid for x in owners):
            raise Invalid('Other owners hold through this company — remove them first.')
        d['registry']['owners'] = [x for x in owners if x['rid'] != rid]
        self._save(uid, d, 'ubo.register_owner_removed', {})
        return self.get(uid)

    def find_company(self, name, ch_key, http=None):
        """Look the company up by name only (Companies House + GLEIF). The analyst then picks the right result."""
        try:
            r = reg.find_company(name, ch_key, http=http)
        except reg.RegisterError as e:
            raise Invalid(str(e))
        self.db.audit('ubo.company_search', None, {'sources': {k: v['status'] for k, v in r['sources'].items()}, 'results': len(r['results']),
                                                   'query_sha256': hashlib.sha256(r['query'].lower().encode()).hexdigest()[:16]})
        return r

    # ------------------------------------------------------------------ analysis
    @staticmethod
    def _effective(owners, key, parent_key, share_of):
        by = {o[key]: o for o in owners}
        out = {}
        for o in owners:
            rng, cur, path, hops, chain_ok = [100.0, 100.0], o, [], 0, True
            while cur is not None and hops < 20:
                s = share_of(cur)
                if s is None:
                    chain_ok = False
                    break
                rng = [rng[0] * s[0] / 100, rng[1] * s[1] / 100]
                path.append(cur[key])
                cur = by.get(cur.get(parent_key)) if cur.get(parent_key) else None
                hops += 1
            out[o[key]] = dict(range=rng if chain_ok else None, path=path, layers=len(path) - 1 if path else 0)
        return out

    def analyse(self, d):
        thr = d['threshold']
        declared = d['declared']
        r_owners = (d.get('registry') or {}).get('owners', [])
        d_eff = self._effective(declared, 'id', 'parent', lambda o: [o['share'], o['share']] if o.get('share') is not None else None)
        r_eff = self._effective(r_owners, 'rid', 'parent', lambda o: o.get('share'))

        def flag(o, eff):
            if o['kind'] == 'company':
                return dict(key='company', label='Company in the ownership chain — look through to the people behind it')
            ctrl = o.get('control') if isinstance(o.get('control'), str) else ' '.join(o.get('control') or [])
            other_control = bool(re.search(r'appoint|remove|influence|control|trust|firm|direct', ctrl or '', re.I)) and not re.search(r'ownership of shares|voting rights', ctrl or '', re.I)
            rng = eff['range']
            if rng is None:
                if other_control:
                    return dict(key='control', label='UBO by control (not by shares) — no share recorded')
                return dict(key='unknown', label='Share unknown — confirm')
            if rng[0] >= thr - 1e-9:
                return dict(key='ubo', label=f'UBO — {fmt_range(rng)} (threshold {fmt_range([thr, thr])})')
            if rng[1] >= thr - 1e-9:
                return dict(key='maybe', label=f'Possibly a UBO — {fmt_range(rng)} straddles the {fmt_range([thr, thr])} threshold')
            if other_control:
                return dict(key='control', label='UBO by control (not by shares)')
            return dict(key='below', label=f'Below threshold — {fmt_range(rng)}')

        # Pair declared and register owners of the same kind by name (best explained pairs first).
        pairs = []
        for a in declared:
            for b in r_owners:
                if a['kind'] != b['kind'] or not b.get('name'):
                    continue
                r = names.compare_names([a['name']], [b['name']], corporate=a['kind'] == 'company')
                if r['key'] in ('exact', 'partial', 'variation', 'verify'):
                    pairs.append((r['score'], a['id'], b['rid'], r))
        pairs.sort(key=lambda x: -x[0])
        used_d, used_r, matched = set(), set(), []
        for score, did, rid, r in pairs:
            if did in used_d or rid in used_r:
                continue
            used_d.add(did)
            used_r.add(rid)
            matched.append((did, rid, r))
        reg_checked = any(v['status'].startswith('Completed') for v in ((d.get('registry') or {}).get('sources') or {}).values())
        rows = []
        by_d = {o['id']: o for o in declared}
        by_r = {o['rid']: o for o in r_owners}
        for did, rid, nr in matched:
            a, b = by_d[did], by_r[rid]
            diffs, notes = [], []
            if nr['key'] != 'exact':
                notes.append(f"Name: {nr['note']}")
            if a.get('dob') and b.get('dob'):
                k, why = dates.compare(dates.parse(a['dob']), dates.parse(b['dob']))
                if k == 'contradictory':
                    diffs.append(f"Date of birth: declared {a['dob']}, register {b['dob']}")
                elif k != 'exact':
                    notes.append(f'Date of birth: {why}')
            for f, label in (('nationality', 'Nationality'), ('residence', 'Country of residence')):
                if a.get(f) and b.get(f):
                    ca, cb = countries.canonical(a[f]), countries.canonical(b[f])
                    if ca != cb:
                        (diffs if countries.to_code(a[f]) and countries.to_code(b[f]) else notes).append(f'{label}: declared {a[f]}, register {b[f]}')
            de, re_ = d_eff[did]['range'], r_eff[rid]['range']
            if de and re_ and (de[1] < re_[0] - 1e-9 or de[0] > re_[1] + 1e-9):
                diffs.append(f'Effective share: declared {fmt_range(de)}, register {fmt_range(re_)}')
            rows.append(dict(key=f'd:{did}', declared=did, register=rid, kind=a['kind'], name=a['name'], register_name=b['name'],
                             status='Differs' if diffs else 'Matches', differences=diffs, notes=notes,
                             effective_declared=de, effective_register=re_, flag=flag(a, d_eff[did]) if de or not re_ else flag(b, r_eff[rid]),
                             layers=max(d_eff[did]['layers'], r_eff[rid]['layers'])))
        d_to_r = {did: rid for did, rid, _ in matched}

        def hidden_behind(a):
            """Name of a declared company above this owner whose own owners the register cannot show (e.g. registered abroad)."""
            cur, hops = by_d.get(a.get('parent')), 0
            while cur and hops < 20:
                ro = by_r.get(d_to_r.get(cur['id']))
                if ro and ro.get('layer_note'):
                    return cur['name']
                cur, hops = by_d.get(cur.get('parent')), hops + 1
            return None
        for a in declared:
            if a['id'] in used_d:
                continue
            hb = hidden_behind(a) if reg_checked else None
            status = ('Register not checked' if not reg_checked else
                      f'Not visible on the register — held through {hb}, whose owners the register does not show' if hb else
                      'Declared only — not found on the register')
            rows.append(dict(key=f"d:{a['id']}", declared=a['id'], register=None, kind=a['kind'], name=a['name'], register_name=None,
                             status=status, differences=[], notes=[],
                             effective_declared=d_eff[a['id']]['range'], effective_register=None, flag=flag(a, d_eff[a['id']]), layers=d_eff[a['id']]['layers']))
        for b in r_owners:
            if b['rid'] in used_r:
                continue
            rows.append(dict(key=f"r:{b['rid']}", declared=None, register=b['rid'], kind=b['kind'], name=b['name'], register_name=b['name'],
                             status='On the register only — not declared by the client', differences=[], notes=[b['layer_note']] if b.get('layer_note') else [],
                             effective_declared=None, effective_register=r_eff[b['rid']]['range'], flag=flag(b, r_eff[b['rid']]), layers=r_eff[b['rid']]['layers']))
        order = {'ubo': 0, 'maybe': 1, 'control': 2, 'unknown': 3, 'company': 4, 'below': 5}
        rows.sort(key=lambda x: (order[x['flag']['key']], x['kind'] != 'person', x['name'].lower()))
        return dict(rows=rows, register_checked=reg_checked, declared_eff=d_eff, register_eff=r_eff)

    @staticmethod
    def _party(d, row):
        """Details used to screen one party (declared details preferred, register details otherwise)."""
        src = next((o for o in d['declared'] if o['id'] == row['declared']), None) if row['declared'] else None
        if not src:
            src = next((o for o in (d.get('registry') or {}).get('owners', []) if o['rid'] == row['register']), {})
        nat = src.get('nationality')
        return dict(subject_type='corporate' if row['kind'] == 'company' else 'individual', full_name=src.get('name') or row['name'],
                    dob=src.get('dob') if row['kind'] == 'person' else None, nationalities=nat, residence_country=src.get('residence'),
                    jurisdiction=src.get('jurisdiction') if row['kind'] == 'company' else None)

    def completeness(self, d, analysis):
        reasons = []
        reg_sources = (d.get('registry') or {}).get('sources') or {}
        if not d.get('registry'):
            reasons.append('The public register has not been checked yet.')
        else:
            for k, v in reg_sources.items():
                if not v['status'].startswith('Completed'):
                    reasons.append(f"Register — {k}: {v['status']}. {v.get('message') or ''}".strip())
        if not d['declared']:
            reasons.append('No owners declared by the client have been recorded.')
        for row in analysis['rows']:
            s = d['screening'].get(row['key'])
            if not s:
                reasons.append(f"{row['name']}: not screened against the sanctions lists.")
            elif not s['complete']:
                reasons.append(f"{row['name']}: sanctions screening incomplete ({', '.join(s['incomplete'])}).")
            if row['kind'] == 'person':
                rs = d.get('research', {}).get(row['key'])
                if not rs:
                    reasons.append(f"{row['name']}: PEP and adverse-media research not run.")
                elif rs['failed']:
                    reasons.append(f"{row['name']}: PEP / adverse-media research incomplete ({', '.join(rs['failed'])}).")
            if row['flag']['key'] in ('unknown', 'maybe') and row['kind'] == 'person':
                reasons.append(f"{row['name']}: share not established against the threshold.")
            for o in (d.get('registry') or {}).get('owners', []):
                if o['rid'] == row['register'] and o.get('layer_note') and o['kind'] == 'company':
                    reasons.append(f"{row['name']}: {o['layer_note']}")
        return dict(complete=not reasons, reasons=list(dict.fromkeys(reasons)))

    def get(self, uid):
        row, d = self._load(uid)
        a = self.analyse(d)
        comp = self.completeness(d, a)
        open_hits = [f for f in d['findings'] if f['kind'] == 'sanctions' and f['status'] in ('Search snippet only', 'Needs review')]
        return dict(id=row['id'], ref=row['ref'], status=row['status'], is_demo=bool(row['is_demo']), case_id=row['case_id'],
                    created_at=row['created_at'], updated_at=row['updated_at'], created_by=row['created_by'], **d,
                    analysis=a['rows'], register_checked=a['register_checked'], completeness=comp, open_sanctions_findings=len(open_hits),
                    registry_plan=self.registry_plan(uid), conclusions=CONCLUSIONS, finding_statuses=FINDING_STATUSES, owner_reviews=OWNER_REVIEW,
                    limitations=LIMITATIONS)

    # ------------------------------------------------------------------ screening
    def screening_targets(self, uid, keys=None, people_only=False):
        _, d = self._load(uid)
        rows = self.analyse(d)['rows']
        rows = [r for r in rows if (not keys or r['key'] in keys) and (not people_only or r['kind'] == 'person')]
        return d, [(r, self._party(d, r)) for r in rows]

    def run_sanctions(self, uid, data_dir, sources, threshold, offline, refresh=False, job=None):
        from .demo import generate as demo
        from .screening import sanctions
        row, d = self._load(uid)
        self._editable(row)
        d, targets = self.screening_targets(uid)
        if not targets:
            raise Invalid('Add owners (declared or from the register) before screening.')
        srcs = [s for s in sources if s in sanctions.LISTS] + (['DEMO'] if d.get('simulated') else [])
        snapshots = {}
        summary = []
        for i, (r, party) in enumerate(targets):
            if job and job.cancel.is_set():
                break
            job and job.update(f"Screening {r['kind']} {i + 1} of {len(targets)}", int(100 * i / len(targets)))
            # Lists are downloaded (if needed) for the first owner only; the others use the same stored lists, so a list that
            # could not be downloaded is not requested again for every owner.
            res = sanctions.screen(data_dir, party, srcs, threshold, refresh=refresh and i == 0, offline=offline or i > 0, cancel=job.cancel if job else None,
                                   simulated_list=demo.demo_list_entries() if d.get('simulated') else None, snapshots=snapshots)
            if job:
                for k, v in res['sources'].items():
                    job.source(k, v['status'], v.get('message'))
            incomplete = [k for k, v in res['sources'].items() if not v['status'].startswith('Completed') and k != 'DEMO']
            d['screening'][r['key']] = dict(at=_ts(), by=analyst(), complete=res['complete'], incomplete=incomplete, summary=res['summary'],
                                            sources={k: dict(status=v['status'], message=v.get('message'), hits=v.get('hits', 0),
                                                             list_retrieved=(v.get('list') or {}).get('retrieved_at')) for k, v in res['sources'].items()},
                                            hits=len(res['results']), threshold=threshold)
            # Replace this party's earlier sanctions findings that the analyst has not reviewed yet; keep reviewed ones.
            d['findings'] = [f for f in d['findings'] if not (f['party'] == r['key'] and f['kind'] == 'sanctions' and f['status'] == 'Search snippet only')]
            known = {(f['party'], f.get('record')) for f in d['findings'] if f['kind'] == 'sanctions'}
            for h in res['results']:
                rec = f"{h['source']}:{h['uid']}"
                if (r['key'], rec) in known:
                    continue
                d['findings'].append(dict(id='f' + uuid.uuid4().hex[:8], kind='sanctions', party=r['key'], party_name=r['name'], record=rec,
                                          title=f"{h['source_label']}: {h['name']}", source=h['source_label'], url=None if h.get('simulated') else h['search_url'],
                                          retrieved_at=(res['sources'].get(h['source'], {}).get('list') or {}).get('retrieved_at') or _ts(),
                                          snippet=f"Listed name “{h['name']}” ({h['kind'] or 'record'}); name similarity {h['name_similarity']:.2f} — {h['name_note'].rstrip('.')}. "
                                                  f"Programmes: {', '.join(h['programs']) or 'not stated'}. Preliminary: {h['assessment']['preliminary']['label']}.",
                                          simulated=h.get('simulated', False), status='Search snippet only', note='', reviewed_by=None, reviewed_at=None))
            summary.append(dict(party=r['key'], hits=len(res['results']), complete=res['complete']))
        self._save(uid, d, 'ubo.sanctions_screened', {'parties': len(summary), 'hits': sum(x['hits'] for x in summary),
                                                        'incomplete_parties': sum(1 for x in summary if not x['complete']), 'lists': srcs})
        return summary

    def run_research(self, uid, enabled, keys, job=None):
        from .research import engine as research
        row, d = self._load(uid)
        self._editable(row)
        d, targets = self.screening_targets(uid, people_only=True)
        if not targets:
            raise Invalid('No people to research yet.')
        out = []
        for i, (r, party) in enumerate(targets):
            if job and job.cancel.is_set():
                break
            job and job.update(f'Researching person {i + 1} of {len(targets)}', int(100 * i / len(targets)))
            qnames = research.query_names(party['full_name'], [], True)
            res = research.run(qnames, True, enabled, keys, job, job.cancel if job else None)
            # An enabled source that failed, was cut short or has no key means the research is INCOMPLETE for this person.
            failed = [k for k, v in res['statuses'].items() if k in enabled and (str(v.get('status', '')).startswith(('Unavailable', 'Partial', 'Cancelled'))
                                                                                 or 'key not configured' in str(v.get('status', '')))]
            d['research'][r['key']] = dict(at=_ts(), by=analyst(), sources={k: v.get('status') for k, v in res['statuses'].items()},
                                           failed=sorted({x for x in failed if x}), leads=len(res['leads']))
            seen = {(f['party'], f.get('url')) for f in d['findings']}
            for lead in res['leads']:
                f = research.lead_to_finding(lead, party['full_name'])
                if (r['key'], f.get('url')) in seen or not f.get('url'):
                    continue
                seen.add((r['key'], f.get('url')))
                d['findings'].append(dict(id='f' + uuid.uuid4().hex[:8], kind='research', party=r['key'], party_name=r['name'], record=None,
                                          title=f.get('title') or f.get('url'), source=f.get('source'), url=f.get('url'), retrieved_at=f.get('retrieved_at') or _ts(),
                                          published_at=f.get('published_at'), snippet=f.get('extract') or '', topics=f.get('topic'), simulated=False,
                                          status='Search snippet only', note='', reviewed_by=None, reviewed_at=None))
            out.append(dict(party=r['key'], leads=len(res['leads']), failed=len(failed)))
        self._save(uid, d, 'ubo.research_run', {'people': len(out), 'leads': sum(x['leads'] for x in out), 'sources': enabled})
        return out

    # ------------------------------------------------------------------ analyst review
    def set_finding(self, uid, fid, status, note=''):
        row, d = self._load(uid)
        self._editable(row)
        if status not in FINDING_STATUSES:
            raise Invalid('Unknown status.')
        f = next((x for x in d['findings'] if x['id'] == fid), None)
        if not f:
            raise NotFound('Finding not found')
        if status in ('Verified', 'False positive') and len((note or '').strip()) < 10:
            raise Invalid('Add a short reason (at least 10 characters) for this status.')
        f.update(status=status, note=_clean(note, 1000) or '', reviewed_by=analyst(), reviewed_at=_ts())
        self._save(uid, d, 'ubo.finding_reviewed', {'finding': fid, 'kind': f['kind'], 'status': status})
        return self.get(uid)

    def set_owner_review(self, uid, key, status, note=''):
        row, d = self._load(uid)
        self._editable(row)
        if status not in OWNER_REVIEW:
            raise Invalid('Unknown review status.')
        if key not in {r['key'] for r in self.analyse(d)['rows']}:
            raise NotFound('Owner not found')
        d['reviews'][key] = dict(status=status, note=_clean(note, 1000) or '', by=analyst(), at=_ts())
        self._save(uid, d, 'ubo.owner_reviewed', {'owner': key, 'status': status})
        return self.get(uid)

    def sign_off(self, uid, conclusion, rationale):
        row, d = self._load(uid)
        self._editable(row)
        if conclusion not in CONCLUSIONS:
            raise Invalid('Choose a conclusion.')
        if len((rationale or '').strip()) < MIN_RATIONALE:
            raise Invalid(f'Write a rationale of at least {MIN_RATIONALE} characters.')
        open_hits = [f for f in d['findings'] if f['kind'] == 'sanctions' and f['status'] in ('Search snippet only', 'Needs review')]
        if open_hits:
            raise Invalid(f'Review every sanctions-list finding first ({len(open_hits)} still open): mark each Verified or False positive.')
        a = self.analyse(d)
        comp = self.completeness(d, a)
        d['signoff'] = dict(conclusion=conclusion, rationale=_clean(rationale, 4000), by=analyst(), at=_ts(), complete=comp['complete'],
                            incomplete_reasons=comp['reasons'])
        d['history'].append(dict(event='signed_off', by=analyst(), at=_ts(), conclusion=conclusion))
        self._save(uid, d, 'ubo.signed_off', {'conclusion': conclusion, 'complete': comp['complete'], 'incomplete_reasons': len(comp['reasons'])},
                   status='Signed off')
        return self.get(uid)

    def reopen(self, uid, reason):
        row, d = self._load(uid)
        if row['status'] != 'Signed off':
            raise Invalid('Only a signed-off check can be re-opened.')
        if len((reason or '').strip()) < 10:
            raise Invalid('Give a reason for re-opening (at least 10 characters).')
        d['history'].append(dict(event='reopened', by=analyst(), at=_ts(), reason=_clean(reason, 1000), previous=d.get('signoff')))
        d['signoff'] = None
        self._save(uid, d, 'ubo.reopened', {}, status='In review')
        return self.get(uid)

    # ------------------------------------------------------------------ report
    def report_model(self, uid):
        from . import config
        c = self.get(uid)
        model = dict(report_id='UBO-RPT-' + uuid.uuid4().hex[:10].upper(), generated_at=_ts(), generated_by=analyst(),
                     application=f'{config.APP_NAME} {config.VERSION}', organisation=config.ORGANISATION, signature=config.SIGNATURE, check=c)
        import json
        body = json.dumps({k: v for k, v in model.items() if k != 'generated_at'}, sort_keys=True, default=str).encode()
        model['content_sha256'] = hashlib.sha256(body).hexdigest()
        self.db.audit('ubo.report_generated', c['case_id'], {'ubo_check': uid, 'report_id': model['report_id'], 'sha256': model['content_sha256']})
        return model
