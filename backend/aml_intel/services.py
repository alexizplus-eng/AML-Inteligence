"""Domain services: cases, documents, candidates, decisions, findings, tasks and dashboard.

Every write is a single transaction and appends an audit record that contains identifiers and action names
only (no personal data). Cross-case integrity is enforced: a candidate, finding or decision can only be
read or written through the case it belongs to.
"""
import json
from contextlib import nullcontext
from . import triage
import hashlib
import hmac
import re
import secrets
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

from .identity import engine
from .review import open_decisions, review_state
from .identity.normalize import normalize_name, split_aliases
from .ingestion import ocr, parser, reader
from .security import crypto
from .storage.db import CURRENT_ACTOR, Database, analyst, now

CASE_STATUSES = ('Open', 'In review', 'Awaiting information', 'Escalated', 'Closed')
DECISIONS = {
    'Pending Review': 'Pending Review',
    'Positive Match': 'Positive Match — identity confirmed by analyst',
    'Possible Match': 'Possible Match — further investigation required',
    'False Positive': 'False Positive — identity excluded by analyst',
    'Insufficient Information': 'Insufficient Information',
    'Escalated': 'Escalated for Additional Review',
}
VERIFICATION = ('Verified original source', 'Secondary source', 'Search snippet only', 'Inaccessible source',
                'Unverified claim', 'AI-generated interpretation')
MIN_RATIONALE = 20
FOUR_EYES_DEFAULT = dict(enabled=False, decisions=['Positive Match', 'False Positive', 'Escalated'], risk_based=False, sample_rate=10)
RISK_LEVELS = ('Low', 'Medium', 'High')
_pin_failures = {}

PROFILE_FIELDS = ('subject_type', 'full_name', 'first_name', 'middle_name', 'last_name', 'aliases', 'maiden_name', 'dob',
                  'place_of_birth', 'birth_country', 'father_name', 'mother_name', 'employment_history', 'nationalities', 'residence_country', 'gender', 'occupation', 'employer', 'address',
                  'customer_ref', 'id_numbers', 'additional_info', 'trading_names', 'registration_number', 'lei',
                  'incorporation_date', 'jurisdiction', 'business_activity', 'directors', 'shareholders', 'ubos')


class NotFound(LookupError):
    pass


class Invalid(ValueError):
    pass


def _dec(row, col='data'):
    return crypto.decrypt_json(row[col])


def clean_profile(p: dict) -> dict:
    out = {}
    for k in PROFILE_FIELDS:
        v = p.get(k)
        if isinstance(v, str):
            v = ' '.join(v.split()) if k not in ('additional_info', 'address') else v.strip()
            if len(v) > 2000:
                raise Invalid(f'{k} is too long')
        if v not in (None, '', []):
            out[k] = v
    st = str(out.get('subject_type', 'individual')).lower()
    if st not in ('individual', 'corporate'):
        raise Invalid('subject_type must be individual or corporate')
    out['subject_type'] = st
    if not out.get('full_name'):
        parts = [out.get('first_name'), out.get('middle_name'), out.get('last_name')]
        if any(parts):
            out['full_name'] = ' '.join(x for x in parts if x)
    if not out.get('full_name') or len(normalize_name(out['full_name'])) < 2:
        raise Invalid('A full legal name (or company legal name) is required.')
    for key in ('father_name','mother_name','birth_country','employment_history','full_name','occupation','residence_country','address'):
        if key in out and not isinstance(out[key],str):
            raise Invalid('Enter text for '+key.replace('_',' ')+'.')
    if 'id_numbers' in out and (not isinstance(out['id_numbers'],list) or any(
            not isinstance(v,dict) or not isinstance(v.get('number'),str) or not v['number'].strip() or
            len(v['number'])>128 for v in out['id_numbers'])):
        raise Invalid('Enter each document number as a separate text value.')
    if st == 'corporate':
        # Engine expects generic keys.
        if out.get('trading_names'):
            out['aliases'] = '; '.join(split_aliases(out.get('aliases')) + split_aliases(out['trading_names']))
        if out.get('business_activity') and not out.get('occupation'):
            out['occupation'] = out['business_activity']
        if out.get('lei'):
            out['lei'] = re.sub(r'\s', '', out['lei']).upper()
            if not re.fullmatch(r'[A-Z0-9]{20}', out['lei']):
                raise Invalid('LEI must be 20 alphanumeric characters.')
    for dkey in ('dob', 'incorporation_date'):
        if out.get(dkey):
            from .identity.dates import parse
            if not parse(out[dkey]).year:
                raise Invalid(f'Could not read {dkey.replace("_", " ")} “{out[dkey]}”. Use YYYY-MM-DD, DD/MM/YYYY, MM/YYYY or YYYY.')
    return out


class Services:
    def __init__(self, data_dir: Path):
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        for sub in ('documents', 'lists', 'backups', 'exports', 'logs'):
            (self.data_dir / sub).mkdir(exist_ok=True)
        crypto.init(self.data_dir)
        self.db = Database(self.data_dir / 'aml_intelligence.sqlite3')
        from .clearances import Clearances
        from .register import CustomerRegister
        self.clearances = Clearances(self.db)
        self.register = CustomerRegister(self.db)
        # Additive extension, in a separate namespace so 2.4 backups remain readable.
        from . import resolution
        self.resolution = resolution
        self.db.conn().executescript(resolution.SCHEMA)
        self.db.conn().execute('''CREATE TABLE IF NOT EXISTS case_submissions(
            actor TEXT NOT NULL, request_id TEXT NOT NULL, fingerprint TEXT NOT NULL,
            case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
            PRIMARY KEY(actor, request_id))''')

    # ------------------------------------------------------------------ report formats
    def report_formats(self):
        """Names of the dedicated provider readers that are switched on. Every other report goes through the general reader."""
        from .ingestion.providers import READERS
        off = set(self.db.get_setting('report_formats_off', []) or [])
        return [n for n in READERS if n not in off]

    def report_formats_view(self):
        from .ingestion.providers import READERS
        on = set(self.report_formats())
        return [dict(name=n, enabled=n in on) for n in READERS]

    def set_report_format(self, name, enabled):
        from .ingestion.providers import READERS
        if name not in READERS:
            raise Invalid('Unknown report format')
        off = set(self.db.get_setting('report_formats_off', []) or [])
        (off.discard if enabled else off.add)(name)
        self.db.set_setting('report_formats_off', sorted(off))
        self.db.audit('settings.report_format', None, {'format': name, 'enabled': bool(enabled)})
        return self.report_formats_view()

    # ------------------------------------------------------------------ cases
    def _next_ref(self, c):
        year = datetime.now().year
        r = c.execute("SELECT ref FROM cases WHERE ref LIKE ? ORDER BY id DESC LIMIT 1", (f'AML-{year}-%',)).fetchone()
        n = int(r['ref'].rsplit('-', 1)[1]) + 1 if r else 1
        return f'AML-{year}-{n:05d}'

    def find_duplicates(self, profile, exclude=None):
        name = normalize_name(profile.get('full_name', ''))
        def identifiers(p):
            return {(str(v.get('type','')).casefold(), re.sub(r'[- ]','',str(v.get('number') or '').casefold()))
                    for v in (p.get('id_numbers') or []) if isinstance(v,dict) and v.get('type') and len(str(v.get('number') or ''))>=5}
        ids=identifiers(profile)
        dups = []
        for case in self.list_cases(include_demo=True):
            if case['id'] == exclude:
                continue
            p = case['profile']
            same_name = normalize_name(p.get('full_name', '')) == name
            same_id = (profile.get('lei') and p.get('lei') == profile.get('lei')) or (
                profile.get('registration_number') and normalize_name(p.get('registration_number', '')) == normalize_name(profile['registration_number']))
            same_id = same_id or bool(ids & identifiers(p))
            same_dob = False
            if same_name and profile.get('dob') and p.get('dob'):
                from .identity.dates import parse
                # A plausible shared reading triggers a warning, never an identity decision.
                same_dob = any(all(not x or not y or x==y for x,y in zip(a,b))
                    for a in parse(profile['dob']).readings() for b in parse(p['dob']).readings())
            if same_id or (same_name and (same_dob or not profile.get('dob') or not p.get('dob'))):
                dups.append(dict(id=case['id'], ref=case['ref'], name=p.get('full_name'), status=case['status'],
                                 reason='Same identifier' if same_id else 'Same name' + (' and compatible birth date' if same_dob else '')))
        return dups

    def create_case(self, profile, is_demo=False, review_days=365, allow_duplicate=False, target_days=None, risk_level=None, request_id=None):
        profile = clean_profile(profile)
        if risk_level not in (None, '') and risk_level not in RISK_LEVELS:
            raise Invalid('Risk level must be Low, Medium or High.')
        if request_id is not None and (not isinstance(request_id,str) or not re.fullmatch('[a-f0-9]{32}',request_id)):
            raise Invalid('Invalid save reference. Open the case list to check whether this case was saved.')
        signature=self.resolution.fingerprint([profile,risk_level,bool(is_demo)]) if request_id else None
        ts = now()
        due = (date.today() + timedelta(days=review_days)).isoformat() if review_days else None
        with self.db.tx() as c:
            if request_id:
                previous=c.execute('''SELECT k.id,k.ref,k.status,s.fingerprint FROM case_submissions s
                              JOIN cases k ON k.id=s.case_id WHERE s.actor=? AND s.request_id=?''',
                              (analyst(),request_id)).fetchone()
                if previous:
                    if previous['fingerprint']!=signature or previous['status']=='Closed':
                        raise Invalid('This submission was already saved as '+previous['ref']+'. Open that case before making further changes.')
                    return dict(id=previous['id'],ref=previous['ref'],already_saved=True)
            dups=self.find_duplicates(profile)
            if dups and not allow_duplicate:
                return dict(duplicates=dups)
            ref = self._next_ref(c)
            target = (date.today() + timedelta(days=int(target_days))).isoformat() if target_days else None
            cur = c.execute('INSERT INTO cases(ref,subject_type,status,is_demo,review_due,created_at,updated_at,created_by,data,assignee,target_date,risk_level) '
                            'VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
                            (ref, profile['subject_type'], 'Open', int(is_demo), due, ts, ts, analyst(), crypto.encrypt_json(profile),
                             analyst(), target, risk_level or None))
            cid = cur.lastrowid
            if request_id:
                c.execute('INSERT INTO case_submissions(actor,request_id,fingerprint,case_id) VALUES(?,?,?,?)',
                          (analyst(),request_id,signature,cid))
            self.db.audit('case.created', cid, {'ref': ref, 'demo': bool(is_demo), 'duplicate_override': bool(dups)}, conn=c)
        return dict(id=cid, ref=ref)

    def _case_row(self, cid):
        r = self.db.one('SELECT * FROM cases WHERE id=?', (cid,))
        if not r:
            raise NotFound('Case not found')
        return r

    def _case_summary(self, r):
        return dict(id=r['id'], ref=r['ref'], subject_type=r['subject_type'], status=r['status'], is_demo=bool(r['is_demo']),
                    review_due=r['review_due'], created_at=r['created_at'], updated_at=r['updated_at'], created_by=r['created_by'],
                    assignee=r['assignee'], target_date=r['target_date'], risk_level=r['risk_level'], profile=_dec(r))

    def list_cases(self, include_demo=True, q=None, status=None):
        rows = self.db.query('SELECT * FROM cases ORDER BY updated_at DESC')
        out = []
        stats = {r['case_id']: r for r in self.db.query(
            "SELECT case_id, COUNT(*) n FROM candidates WHERE state='active' GROUP BY case_id")}
        for r in rows:
            if not include_demo and r['is_demo']:
                continue
            if status and r['status'] != status:
                continue
            s = self._case_summary(r)
            if q and normalize_name(q) not in normalize_name(' '.join([s['ref'], s['profile'].get('full_name', ''), s['profile'].get('customer_ref', ''), s['profile'].get('aliases', '') if isinstance(s['profile'].get('aliases'), str) else ''])):
                continue
            s['candidate_count'] = stats[r['id']]['n'] if r['id'] in stats else 0
            out.append(s)
        return out

    def get_case(self, cid):
        s = self._case_summary(self._case_row(cid))
        s['documents'] = self.list_documents(cid)
        s['candidates'] = self.list_candidates(cid)
        s['triage'] = triage.summary(s['candidates'])
        s['triage']['snapshot'] = self.review_snapshot(cid, s['candidates'])
        s['findings'] = self.list_findings(cid)
        s['runs'] = self.list_runs(cid)
        s['resolution'] = self.resolution.overview(self,s)
        s['tasks'] = self.list_tasks(cid)
        s['completions'] = [crypto.decrypt_json(x.encode()) for x in self.db.get_setting(f'completion_{cid}', [])]
        return s

    def _require_open(self, cid):
        if self._case_row(cid)['status'] == 'Closed':
            raise Invalid('Reopen the case before changing screening evidence.')

    def _require_new_review(self, conn, cid, kid, reason):
        # Keep the original conclusion and its approvals in the immutable history.
        latest = conn.execute('SELECT id,decision FROM decisions WHERE candidate_id=? ORDER BY id DESC LIMIT 1', (kid,)).fetchone()
        if latest and latest['decision'] != 'Pending Review':
            conn.execute('INSERT INTO decisions(case_id,candidate_id,decision,analyst,created_at,supersedes_id,review_status,data) '
                         'VALUES(?,?,?,?,?,?,?,?)', (cid, kid, 'Pending Review', analyst(), now(), latest['id'], 'Not required',
                         crypto.encrypt_json(dict(rationale=reason, references=[], follow_up='Compare the updated evidence.'))))
            self.clearances.supersede(conn, kid)
            self.db.audit('decision.recheck_required', cid, {'candidate_id':kid, 'previous_id':latest['id']}, conn=conn)

    def update_profile(self, cid, profile):
        old = self._case_summary(self._case_row(cid))['profile']
        profile = clean_profile({**profile, 'subject_type': old['subject_type']})
        changed = sorted(k for k in set(old) | set(profile) if old.get(k) != profile.get(k))
        with self.db.tx() as c:
            self._require_open(cid)
            if changed:
                for r in c.execute("SELECT id FROM candidates WHERE case_id=? AND state='active'", (cid,)).fetchall():
                    self._require_new_review(c, cid, r['id'], 'Customer details changed. Review the new comparison.')
            c.execute('UPDATE cases SET data=?, updated_at=? WHERE id=?', (crypto.encrypt_json(profile), now(), cid))
            self.db.audit('case.profile_updated', cid, {'fields': changed}, conn=c)
        self.reassess(cid)
        self.resolution.run(self,cid,'Customer details reviewed',allow=False)
        return self.get_case(cid)

    def set_case_meta(self, cid, status=None, review_due=None, closure_note=None):
        self._case_row(cid)
        with self.db.tx() as c:
            if status:
                if status == 'Closed':
                    self.resolution.guard_closure(self,cid)
                    outstanding = open_decisions(c, cid)
                    if outstanding:
                        raise Invalid(f'{len(outstanding)} record(s) still need evidence, a final decision or approval. Open Match review to continue.')
                    if not c.execute("SELECT 1 FROM candidates WHERE case_id=? AND state='active'", (cid,)).fetchone():
                        if not c.execute("SELECT 1 FROM documents WHERE case_id=?", (cid,)).fetchone():
                            raise Invalid('Add a report or a manual screening record before closing this case.')
                        if not isinstance(closure_note, str) or len(closure_note.strip()) < MIN_RATIONALE:
                            raise Invalid('No records were detected. Review the original and document the result before closing.')
                    if c.execute('SELECT 1 FROM tasks WHERE case_id=? AND done=0', (cid,)).fetchone():
                        raise Invalid('Complete the outstanding follow-up tasks first.')
                    last = next((r for r in self.list_runs(cid) if r.get('kind') == 'sanctions'), None)
                    if last and not last.get('complete'):
                        raise Invalid('The latest sanctions check is incomplete. Check source availability and repeat the check.')
                if status not in CASE_STATUSES:
                    raise Invalid('Unknown case status')
                previous_status=self._case_row(cid)['status']
                c.execute('UPDATE cases SET status=?, updated_at=? WHERE id=?', (status, now(), cid))
                if status!='Closed' and (previous_status=='Closed' or status not in ('Open','In review')):
                    self.resolution.invalidate(self,c,cid,'Case reopened or escalated. Verify the earlier exclusion.')
                note = closure_note.strip() if status == 'Closed' and isinstance(closure_note,str) else ''
                if note:
                    key = f'completion_{cid}'
                    notes = self.db.get_setting(key, [])
                    notes.append(crypto.encrypt_json(dict(at=now(), by=analyst(), note=note)).decode())
                    c.execute('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
                              (key, json.dumps(notes)))
                self.db.audit('case.status', cid, {'status': status, 'completion_note': bool(note)}, conn=c)
            if review_due is not None:
                if review_due:
                    date.fromisoformat(review_due)
                c.execute('UPDATE cases SET review_due=?, updated_at=? WHERE id=?', (review_due or None, now(), cid))
                self.db.audit('case.review_due', cid, {'review_due': review_due}, conn=c)

    def set_case_work(self, cid, assignee=..., target_date=..., expected_assignee=...):
        """Owner of the case and the team's internal target date (not a legal deadline)."""
        self._case_row(cid)
        with self.db.tx() as c:
            if assignee is not ...:
                row = self._case_row(cid)
                if expected_assignee is not ... and row['assignee'] != expected_assignee:
                    raise Invalid('The owner has changed. Refresh My work to see who is handling this case.')
                if expected_assignee is None and row['status'] == 'Closed':
                    raise Invalid('This case has been closed. Refresh My work.')
                a = ' '.join(str(assignee or '').split())[:80] or None
                if a is not None and len(a) < 2:
                    raise Invalid('Enter the name of the person the case is assigned to.')
                c.execute('UPDATE cases SET assignee=?, updated_at=? WHERE id=?', (a, now(), cid))
                self.db.audit('case.assigned', cid, {'assignee': a}, conn=c)
            if target_date is not ...:
                if target_date:
                    date.fromisoformat(target_date)
                c.execute('UPDATE cases SET target_date=?, updated_at=? WHERE id=?', (target_date or None, now(), cid))
                self.db.audit('case.target_date', cid, {'target_date': target_date or None}, conn=c)

    def set_risk_level(self, cid, level, reason=''):
        """Customer risk level used by the risk-based review policy. Set by a reviewer, with a reason."""
        self._case_row(cid)
        if level not in RISK_LEVELS and level not in (None, ''):
            raise Invalid('Risk level must be Low, Medium or High.')
        if len(' '.join(str(reason or '').split())) < 10:
            raise Invalid('Give the reason for the risk level (at least 10 characters).')
        with self.db.tx() as c:
            old = c.execute('SELECT risk_level FROM cases WHERE id=?', (cid,)).fetchone()['risk_level']
            c.execute('UPDATE cases SET risk_level=?, updated_at=? WHERE id=?', (level or None, now(), cid))
            if level!=old:
                self.resolution.invalidate(self,c,cid,'Case risk changed. Verify the earlier exclusion.')
            self.db.audit('case.risk_level', cid, {'from': old, 'to': level or None, 'reason_given': True}, conn=c)
        # The reason may name the customer: kept encrypted with the case, not in the audit text.
        notes = self.db.get_setting(f'risk_notes_{cid}', []) or []
        self.db.set_setting(f'risk_notes_{cid}', notes + [crypto.encrypt_json(dict(at=now(), by=analyst(), level=level or None, reason=reason)).decode()])

    def risk_history(self, cid):
        return [crypto.decrypt_json(x.encode()) for x in self.db.get_setting(f'risk_notes_{cid}', []) or []]

    def delete_case(self, cid):
        r = self._case_row(cid)
        files = [d['stored_name'] for d in self.db.query('SELECT stored_name FROM documents WHERE case_id=?', (cid,))]
        with self.db.tx() as c:
            c.execute('DELETE FROM cases WHERE id=?', (cid,))
            c.execute('DELETE FROM settings WHERE key=?', (f'risk_notes_{cid}',))
            c.execute('DELETE FROM settings WHERE key=?', (f'completion_{cid}',))
            self.db.audit('case.deleted', cid, {'ref': r['ref']}, conn=c)
        for f in files:
            p = self.data_dir / 'documents' / f
            if p.exists():
                p.unlink()

    def touch(self, c, cid):
        c.execute('UPDATE cases SET updated_at=? WHERE id=?', (now(), cid))

    # -------------------------------------------------------------- documents
    def add_document(self, cid, filename, data: bytes, ocr_enabled=True, ocr_lang='eng', progress=None):
        self._require_open(cid)
        profile = self._case_summary(self._case_row(cid))['profile']
        reader.validate_bytes(data)
        digest = hashlib.sha256(data).hexdigest()
        if self.db.one('SELECT id FROM documents WHERE case_id=? AND sha256=?', (cid, digest)):
            raise Invalid('This exact file has already been imported into this case.')
        safe_name = re.sub(r'[^\w.\- ]', '_', Path(filename or 'report.pdf').name)[:120]
        progress and progress('Extracting text in isolated process', 10)
        pages = reader.extract_pages(data)
        warnings = []
        if ocr_enabled:
            progress and progress('Running local OCR on scanned pages', 35)
            warnings += ocr.enhance(data, pages, ocr_lang)
        elif any(p['status'] == 'no_text' for p in pages):
            warnings.append('Some pages have no embedded text and OCR was disabled — review them manually.')
        for p in pages:
            if p['status'] == 'error':
                warnings.append(f'Page {p["page"]}: extraction error — {p.get("error", "")}')
        progress and progress('Identifying candidate records', 60)
        parsed = parser.parse(pages, formats=self.report_formats())
        warnings += parsed['warnings']
        stored = secrets.token_hex(16) + '.bin'
        (self.data_dir / 'documents' / stored).write_bytes(crypto.encrypt(data))
        ts = now()
        from .ingestion.providers import customer_profile
        report_customer = customer_profile(parsed.get('customer') or {})
        consistency = self.compare_report_customer(profile, report_customer, parsed.get('customer') or {})
        warnings = [c['message'] for c in consistency if c['level'] == 'bad'] + warnings
        meta = dict(filename=safe_name, provider_hint=parsed['provider_hint'], declared_counts=parsed['declared_counts'],
                    report_customer=report_customer, report_customer_evidence={k: (v if isinstance(v, list) else {kk: v.get(kk) for kk in ('page', 'line', 'evidence')})
                                                                            for k, v in (parsed.get('customer') or {}).items()},
                    consistency=consistency,
                    extracted_count=len(parsed['candidates']), warnings=warnings, injection=parsed['injection'],
                    unassigned=parsed['unassigned'], boilerplate=parsed['boilerplate'],
                    ocr_pages=[p['page'] for p in pages if p['method'].startswith('local OCR')],
                    ocr_confidence={p['page']: p['confidence'] for p in pages if p.get('confidence') is not None})
        progress and progress('Comparing identity attributes', 80)
        with self.db.tx() as c:
            self._require_open(cid)
            cur = c.execute('INSERT INTO documents(case_id,sha256,size,page_count,status,uploaded_at,stored_name,data) VALUES(?,?,?,?,?,?,?,?)',
                            (cid, digest, len(data), len(pages), 'Extracted with warnings' if warnings else 'Extracted', ts, stored, crypto.encrypt_json(meta)))
            did = cur.lastrowid
            for p in pages:
                c.execute('INSERT INTO pages(document_id,page_no,data) VALUES(?,?,?)', (did, p['page'], crypto.encrypt_json(p)))
            base = c.execute('SELECT COALESCE(MAX(seq),0) FROM candidates WHERE case_id=?', (cid,)).fetchone()[0]
            for cand in parsed['candidates']:
                for vals in cand['attributes'].values():
                    for v in vals:
                        v['document'] = did
                cand.update(document_id=did, document_name=safe_name, history=[], parent_ids=[])
                cand['assessment'] = engine.assess(profile, cand)
                c.execute('INSERT INTO candidates(case_id,document_id,seq,state,origin,created_at,updated_at,data) VALUES(?,?,?,?,?,?,?,?)',
                          (cid, did, base + cand['seq'], 'active', 'extracted', ts, ts, crypto.encrypt_json(cand)))
            self.touch(c, cid)
            self.resolution.invalidate(self,c,cid,'A new screening document was added.')
            self.db.audit('document.imported', cid, {'document_id': did, 'sha256': digest, 'pages': len(pages),
                                                     'candidates': len(parsed['candidates']), 'warnings': len(warnings),
                                                     'injection_flags': len(parsed['injection'])}, conn=c)
        self.resolution.run(self,cid,'Report imported',allow=False)
        progress and progress('Done', 100)
        return dict(id=did, candidates=len(parsed['candidates']), warnings=warnings)

    def compare_report_customer(self, profile, rc, raw=None):
        """Check that a provider report was run for this case's customer. Returns a list of findings."""
        from .identity import dates as _d, names as _n
        out = []
        if not rc:
            return out
        page = lambda k: (raw or {}).get(k, {}).get('page') if isinstance((raw or {}).get(k), dict) else None
        if rc.get('full_name') and profile.get('full_name'):
            r = _n.compare_names([profile['full_name']], [rc['full_name']])
            if r['key'] in ('contradictory', 'verify'):
                out.append(dict(field='Name', level='bad', page=page('full_name'),
                                message=f"Report was screened for “{rc['full_name']}”, but the case customer is “{profile['full_name']}”. Check that this report belongs to this case."))
            else:
                out.append(dict(field='Name', level='ok', page=page('full_name'), message=f"Screened name “{rc['full_name']}” agrees with the case customer."))
        if rc.get('dob') and profile.get('dob'):
            k, _ = _d.compare(_d.parse(profile['dob']), _d.parse(rc['dob']))
            if k == 'contradictory':
                out.append(dict(field='Date of birth', level='bad', page=page('dob'), message=f"Report was screened with date of birth {rc['dob']}; the case has {profile['dob']}."))
            else:
                out.append(dict(field='Date of birth', level='ok', page=page('dob'), message=f"Screened date of birth {rc['dob']} agrees with the case."))
        missing = [k for k in rc if k not in ('subject_type',) and not profile.get(k)]
        if missing:
            out.append(dict(field='Profile', level='info', fields=missing,
                            message='The report contains customer details missing from the case: ' + ', '.join(missing) + '.'))
        return out

    def apply_report_customer(self, cid, did):
        """Fill empty case-profile fields from the customer data printed in a provider report (never overwrites)."""
        meta = _dec(self._doc_row(cid, did))
        rc = meta.get('report_customer') or {}
        profile = self._profile(cid)
        added = [k for k, v in rc.items() if k != 'subject_type' and v and not profile.get(k)]
        if not added:
            raise Invalid('Nothing to add — the case profile already has these fields.')
        self.update_profile(cid, {**profile, **{k: rc[k] for k in added}})
        self.db.audit('case.profile_from_report', cid, {'document_id': did, 'fields': added})
        return added

    def preview_reports(self, files):
        """Read uploaded provider reports without storing them and propose a customer profile."""
        from .identity import dates as _d
        from .ingestion.providers import customer_profile
        order = {'World-Check (LSEG)': 0, 'Bridger Insight XG (LexisNexis)': 1}
        reports, merged, sources, conflicts = [], {}, {}, []
        for name, data in files:
            reader.validate_bytes(data)
            pages = reader.extract_pages(data)
            parsed = parser.parse(pages, formats=self.report_formats())
            rc = customer_profile(parsed.get('customer') or {})
            reports.append(dict(file=name, provider=parsed['provider_hint'] or 'Not recognised', customer=rc,
                                candidates=[c['name'] for c in parsed['candidates']], warnings=parsed['warnings'][:5]))
        for r in sorted(reports, key=lambda r: order.get(r['provider'], 5)):
            for k, v in r['customer'].items():
                if k not in merged:
                    merged[k], sources[k] = v, r['file']
                elif k == 'dob' and _d.compare(_d.parse(merged[k]), _d.parse(v))[0] == 'contradictory':
                    conflicts.append(f"Date of birth differs: {merged[k]} ({sources[k]}) vs {v} ({r['file']})")
                elif k == 'full_name' and normalize_name(merged[k]) != normalize_name(v):
                    conflicts.append(f"Name differs: “{merged[k]}” ({sources[k]}) vs “{v}” ({r['file']})")
        register = None
        if merged.get('customer_ref'):
            hit = self.register.peek(merged['customer_ref'])
            if hit:
                rp = hit['profile']
                diffs = []
                if rp.get('full_name') and merged.get('full_name') and normalize_name(rp['full_name']) != normalize_name(merged['full_name']):
                    diffs.append('name')
                if rp.get('dob') and merged.get('dob') and _d.compare(_d.parse(rp['dob']), _d.parse(merged['dob']))[0] == 'contradictory':
                    diffs.append('date of birth')
                register = dict(found=True, profile=rp, risk_level=hit['risk_level'], imported_at=hit['imported_at'], differences=diffs)
            else:
                register = dict(found=False)
        return dict(reports=reports, profile=merged, sources=sources, conflicts=conflicts, register=register)

    def list_documents(self, cid):
        out = []
        for r in self.db.query('SELECT * FROM documents WHERE case_id=? ORDER BY id', (cid,)):
            m = _dec(r)
            out.append(dict(id=r['id'], sha256=r['sha256'], size=r['size'], page_count=r['page_count'], status=r['status'],
                            uploaded_at=r['uploaded_at'], **m))
        return out

    def _doc_row(self, cid, did):
        r = self.db.one('SELECT * FROM documents WHERE id=? AND case_id=?', (did, cid))
        if not r:
            raise NotFound('Document not found in this case')
        return r

    def document_bytes(self, cid, did):
        r = self._doc_row(cid, did)
        return crypto.decrypt((self.data_dir / 'documents' / r['stored_name']).read_bytes()), _dec(r)

    def document_pages(self, cid, did):
        self._doc_row(cid, did)
        return [_dec(r) for r in self.db.query('SELECT data FROM pages WHERE document_id=? ORDER BY page_no', (did,))]

    # ------------------------------------------------------------- candidates
    def _cand_row(self, cid, kid):
        r = self.db.one('SELECT * FROM candidates WHERE id=? AND case_id=?', (kid, cid))
        if not r:
            raise NotFound('Candidate not found in this case')
        return r

    def _candidate(self, r, with_history=False):
        d = _dec(r)
        d.update(id=r['id'], case_id=r['case_id'], seq=r['seq'], state=r['state'], origin=r['origin'],
                 document_id=r['document_id'], created_at=r['created_at'], updated_at=r['updated_at'])
        dec = self.db.query('SELECT * FROM decisions WHERE candidate_id=? ORDER BY id', (r['id'],))
        hist = []
        for x in dec:
            dd = _dec(x)
            reviews = [dict(id=v['id'], supervisor=v['supervisor'], outcome=v['outcome'], created_at=v['created_at'], **_dec(v))
                       for v in self.db.query('SELECT * FROM decision_reviews WHERE decision_id=? ORDER BY id', (x['id'],))]
            hist.append(dict(id=x['id'], decision=x['decision'], label=DECISIONS.get(x['decision'], x['decision']), analyst=x['analyst'],
                             created_at=x['created_at'], supersedes_id=x['supersedes_id'], review_status=x['review_status'], reviews=reviews, **dd))
        d['decision'] = hist[-1] if hist else None
        from .casesummary import suggestion
        d['suggestion'] = suggestion(d.get('assessment'))
        d['review_revision'] = hashlib.sha256(r['data']).hexdigest()
        d['review'] = review_state(d.get('assessment'), d['decision'])
        d['decision_history'] = hist
        owner = CURRENT_ACTOR.get()
        dr = (self.db.one('SELECT * FROM team_drafts WHERE candidate_id=? AND owner=?', (r['id'], owner))
              if owner else self.db.one('SELECT * FROM drafts WHERE candidate_id=?', (r['id'],)))
        d['draft'] = dict(_dec(dr), updated_at=dr['updated_at']) if dr else None
        d['finding_count'] = self.db.one('SELECT COUNT(*) n FROM findings WHERE candidate_id=?', (r['id'],))['n']
        return d

    def list_candidates(self, cid, include_superseded=False):
        sql = 'SELECT * FROM candidates WHERE case_id=?' + ('' if include_superseded else " AND state='active'") + ' ORDER BY seq, id'
        ks = [self._candidate(r) for r in self.db.query(sql, (cid,))]
        self._link(ks)
        profile = self._profile(cid)
        for k in ks:
            k['prior_clearance'] = self.clearances.find(profile, k) if k['state'] == 'active' else None
            triage.apply(profile, k)
        self.resolution.annotate(profile,ks,self.resolution.policy(self.db))
        return ks

    @staticmethod
    def _link(ks):
        """Mark records in different reports that appear to describe the same listed subject (provider ID, or name + birth year)."""
        from .identity import dates as _d, names as _n
        def ids(k):
            return {re.sub(r'\W', '', v['value']).lower() for v in k['attributes'].get('reference_id', [])}
        def years(k):
            return {_d.parse(v['value']).year for v in k['attributes'].get('dob', [])} - {None}
        for k in ks:
            k['links'] = []
        if len({k.get('document_id') for k in ks}) < 2:
            return
        for i, a in enumerate(ks):
            for b in ks[i + 1:]:
                if a.get('document_id') == b.get('document_id') or a['state'] != 'active' or b['state'] != 'active':
                    continue
                reason = None
                if ids(a) & ids(b):
                    reason = 'same provider record ID ' + ', '.join(sorted(ids(a) & ids(b)))
                else:
                    r = _n.compare_names([a['name']] + [x['value'] for x in a['attributes'].get('aliases', [])], [b['name']] + [x['value'] for x in b['attributes'].get('aliases', [])])
                    if r['key'] in ('exact', 'partial') and (years(a) & years(b)):
                        reason = 'same name and birth year'
                if reason:
                    a['links'].append(dict(id=b['id'], seq=b['seq'], name=b['name'], document=b.get('document_name'), reason=reason))
                    b['links'].append(dict(id=a['id'], seq=a['seq'], name=a['name'], document=a.get('document_name'), reason=reason))

    def get_candidate(self, cid, kid):
        row = self._cand_row(cid, kid)
        if row['state'] == 'active':
            return next(k for k in self.list_candidates(cid) if k['id'] == kid)
        k = self._candidate(row)
        k.update(links=[], prior_clearance=None)
        triage.apply(self._profile(cid), k)
        return k

    def _profile(self, cid):
        return self._case_summary(self._case_row(cid))['profile']

    def _save_candidate(self, c, kid, data, action, cid, detail):
        self._require_open(cid)
        self._require_new_review(c, cid, kid, 'Candidate evidence changed. Review the new comparison.')
        data['assessment'] = engine.assess(self._profile(cid), data)
        c.execute('UPDATE candidates SET data=?, updated_at=? WHERE id=?', (crypto.encrypt_json(data), now(), kid))
        self.touch(c, cid)
        self.db.audit(action, cid, dict(candidate_id=kid, **detail), conn=c)

    def edit_attribute(self, cid, kid, key, index, value, reason=''):
        r = self._cand_row(cid, kid)
        data = _dec(r)
        attrs = data.setdefault('attributes', {})
        vals = attrs.setdefault(key, [])
        value = ' '.join(str(value or '').split())
        ts = now()
        if index is None or index >= len(vals):
            if not value:
                raise Invalid('Enter a value')
            vals.append(dict(value=value, source='analyst', added_by=analyst(), added_at=ts, evidence=reason or 'Added by analyst'))
            op = 'added'
        else:
            item = vals[index]
            item.setdefault('original_value', item['value'])
            if not value:
                item['removed'] = True
                vals.pop(index)
                data.setdefault('removed_attributes', []).append(dict(key=key, item=item, removed_by=analyst(), removed_at=ts, reason=reason))
                op = 'removed'
            else:
                item.update(value=value, source='analyst-corrected', edited_by=analyst(), edited_at=ts)
                op = 'corrected'
        if key == 'name' and attrs.get('name'):
            data['name'] = attrs['name'][0]['value']
        data.setdefault('history', []).append(dict(ts=ts, by=analyst(), op=op, key=key, reason=reason))
        with self.db.tx() as c:
            self._save_candidate(c, kid, data, 'candidate.attribute_' + op, cid, {'key': key})
        return self.get_candidate(cid, kid)

    def add_manual_candidate(self, cid, name, attributes=None, page=None, document_id=None):
        if not name or not name.strip():
            raise Invalid('Candidate name is required')
        attrs = {'name': [dict(value=name.strip(), source='analyst', page=page, evidence='Manually entered by analyst', document=document_id)]}
        for k, v in (attributes or {}).items():
            if v:
                attrs[k] = [dict(value=str(v).strip(), source='analyst', page=page, evidence='Manually entered by analyst', document=document_id)]
        data = dict(name=name.strip(), pages=[page] if page else [], attributes=attrs, lines=[], warnings=['Manually entered — verify against the original source.'],
                    provider_classification='Not reported', provider_score=None, history=[], parent_ids=[], document_name=None)
        data['assessment'] = engine.assess(self._profile(cid), data)
        ts = now()
        if document_id:
            doc = self._doc_row(cid, document_id)
            if page is not None and (type(page) is not int or page < 1 or page > doc['page_count']):
                raise Invalid('Choose a page within the source document.')
            data['document_name'] = _dec(doc).get('filename')
        with self.db.tx() as c:
            self._require_open(cid)
            seq = c.execute('SELECT COALESCE(MAX(seq),0)+1 FROM candidates WHERE case_id=?', (cid,)).fetchone()[0]
            cur = c.execute('INSERT INTO candidates(case_id,document_id,seq,state,origin,created_at,updated_at,data) VALUES(?,?,?,?,?,?,?,?)',
                            (cid, document_id, seq, 'active', 'manual', ts, ts, crypto.encrypt_json(data)))
            self.touch(c, cid)
            self.db.audit('candidate.manual_added', cid, {'candidate_id': cur.lastrowid}, conn=c)
        return self.get_candidate(cid, cur.lastrowid)

    def split_candidate(self, cid, kid, at_line):
        """Split a wrongly combined record at a line index of its raw lines. Originals are preserved (superseded)."""
        r = self._cand_row(cid, kid)
        if r['state'] != 'active':
            raise Invalid('Only active candidates can be split')
        data = _dec(r)
        lines = data.get('lines') or []
        if not 0 < at_line < len(lines):
            raise Invalid('Choose a split line inside the record')
        cut = (lines[at_line]['page'], lines[at_line]['line'])
        parts = []
        for chunk in (lines[:at_line], lines[at_line:]):
            pos = {(l['page'], l['line']) for l in chunk}
            attrs = {}
            for k, vals in data.get('attributes', {}).items():
                for v in vals:
                    if (v.get('page'), v.get('line')) in pos:
                        attrs.setdefault(k, []).append(dict(v))
            name = (attrs.get('name') or [{}])[0].get('value') or f"{data.get('name', 'Candidate')} (split part {len(parts) + 1})"
            if 'name' not in attrs:
                attrs['name'] = [dict(value=name, page=chunk[0]['page'], line=chunk[0]['line'], evidence=chunk[0]['text'], source='analyst-split')]
            parts.append(dict(name=name, pages=sorted({l['page'] for l in chunk}), attributes=attrs, lines=chunk,
                              provider_classification=(attrs.get('provider_classification') or [{}])[0].get('value', 'Not reported'),
                              provider_score=(attrs.get('provider_score') or [{}])[0].get('value'),
                              warnings=[f'Created by splitting candidate #{r["seq"]} at page {cut[0]} line {cut[1]}; verify.'],
                              history=[], parent_ids=[kid], document_name=data.get('document_name')))
        return self._replace(cid, [kid], parts, 'split')

    def merge_candidates(self, cid, ids):
        ids = list(dict.fromkeys(int(i) for i in ids))
        if len(ids) < 2:
            raise Invalid('Select at least two candidates to merge')
        rows = [self._cand_row(cid, i) for i in ids]
        if any(r['state'] != 'active' for r in rows):
            raise Invalid('Only active candidates can be merged')
        datas = [_dec(r) for r in rows]
        attrs = {}
        for d in datas:
            for k, vals in d.get('attributes', {}).items():
                for v in vals:
                    if v['value'] not in [x['value'] for x in attrs.get(k, [])]:
                        attrs.setdefault(k, []).append(dict(v))
        merged = dict(name=datas[0]['name'], pages=sorted({p for d in datas for p in d.get('pages', []) if p}), attributes=attrs,
                      lines=[l for d in datas for l in d.get('lines', [])],
                      provider_classification=datas[0].get('provider_classification', 'Not reported'),
                      provider_score=datas[0].get('provider_score'),
                      warnings=['Merged from candidates #' + ', #'.join(str(r['seq']) for r in rows) + '; verify that these records describe the same listed subject.'],
                      history=[], parent_ids=ids, document_name=datas[0].get('document_name'))
        return self._replace(cid, ids, [merged], 'merge')

    def _replace(self, cid, old_ids, new_datas, origin):
        profile = self._profile(cid)
        ts = now()
        new_ids = []
        doc = self.db.one('SELECT document_id FROM candidates WHERE id=?', (old_ids[0],))['document_id']
        with self.db.tx() as c:
            self._require_open(cid)
            for i in old_ids:
                c.execute("UPDATE candidates SET state='superseded', updated_at=? WHERE id=?", (ts, i))
            for d in new_datas:
                d['assessment'] = engine.assess(profile, d)
                seq = c.execute('SELECT COALESCE(MAX(seq),0)+1 FROM candidates WHERE case_id=?', (cid,)).fetchone()[0]
                cur = c.execute('INSERT INTO candidates(case_id,document_id,seq,state,origin,created_at,updated_at,data) VALUES(?,?,?,?,?,?,?,?)',
                                (cid, doc, seq, 'active', origin, ts, ts, crypto.encrypt_json(d)))
                new_ids.append(cur.lastrowid)
            self.touch(c, cid)
            self.db.audit('candidate.' + origin, cid, {'from': old_ids, 'to': new_ids}, conn=c)
        return [self.get_candidate(cid, i) for i in new_ids]

    def check_source_ages(self, cid, kid, fetch=None, limit=6):
        """Open the listed subject's source articles and look for an age stated next to their name ("Name, 24, …").
        An age on a known date gives a 12-month birth window that can be compared with the customer's date of birth.
        Only the source addresses already printed in the report are opened; no customer data is sent anywhere."""
        from .identity import provider_check as pc
        from .criteria import evidence
        fetch = fetch or evidence.fetch_html
        r = self._cand_row(cid, kid)
        data = _dec(r)
        profile = self._profile(cid)
        urls, seen = [], set()
        for v in data.get('attributes', {}).get('urls', []):
            u = v['value'].strip()
            if u.startswith('http') and u not in seen and 'worldcompliance.com/metawatch' not in u:
                seen.add(u)
                urls.append((u, pc.date_near_url(v.get('evidence', ''))))
        if not urls:
            raise Invalid('This record lists no source articles to check.')
        results = []
        for u, near in urls[:limit]:
            entry = dict(url=u, checked_at=now())
            try:
                raw, text, final = fetch(u)
                pub = pc.published_date(raw) or near
                entry.update(final_url=final, published=pub)
                ages = pc.ages_in_text(text, data['name'])
                entry['ages'] = ages
                if ages and pub:
                    it = pc.check_age('Source article', ages[0]['age'], pub, profile.get('dob', ''), f' — {urlsplit(final).hostname}')
                    if it:
                        it['finding'] += f' Text: “…{ages[0]["snippet"][:160]}…”'
                        it['url'] = final
                        entry['item'] = it
                entry['status'] = 'age found' if ages else 'no age stated'
                if ages and not pub:
                    entry['status'] = 'age found, article date unknown'
            except Exception as e:  # noqa: BLE001 — each source is independent; record and continue
                entry.update(status='not reachable', error=str(e)[:200])
            results.append(entry)
        data['source_age_checks'] = results
        with self.db.tx() as c:
            self._save_candidate(c, kid, data, 'candidate.source_ages_checked', cid,
                                 {'urls': [x['url'] for x in results], 'ages_found': sum(1 for x in results if x.get('ages'))})
        return dict(results=results, candidate=self.get_candidate(cid, kid))

    @staticmethod
    def decision_check(decision, k):
        """Compare the analyst's decision with the recorded evidence and flag a mismatch for a second look (never blocks)."""
        a = k.get('assessment') or {}
        pk = (a.get('preliminary') or {}).get('key')
        pcheck = a.get('provider_check') or {}
        notes = []
        if decision == 'Positive Match' and pk != 'strong':
            notes.append('You recorded a positive match, but no strong identifier (full date of birth or ID number) is confirmed in the recorded evidence. '
                         'Make sure the rationale names the KYC document or source that confirms it.')
        if decision == 'False Positive' and pk == 'strong':
            notes.append('You recorded a false positive, but the recorded evidence shows a matching strong identifier. Make sure the rationale explains what excludes the customer.')
        if decision == 'False Positive' and pk in ('possible', 'insufficient') and not a.get('contradictory'):
            notes.append('No identifier in the recorded evidence contradicts the customer. Make sure the rationale states what excludes them (e.g. full date of birth, occupation, ID).')
        if decision in ('Positive Match', 'Possible Match') and pcheck.get('counts', {}).get('incorrect'):
            notes.append('The screening provider’s own result contains incorrect ticks or scores (see Provider result check). Do not rely on the provider’s marks.')
        return notes

    def reassess(self, cid):
        profile = self._profile(cid)
        with self.db.tx() as c:
            for r in c.execute("SELECT * FROM candidates WHERE case_id=? AND state='active'", (cid,)).fetchall():
                d = _dec(r)
                d['assessment'] = engine.assess(profile, d)
                c.execute('UPDATE candidates SET data=? WHERE id=?', (crypto.encrypt_json(d), r['id']))
            self.db.audit('case.reassessed', cid, {}, conn=c)

    # -------------------------------------------------------------- decisions
    def save_draft(self, cid, kid, payload):
        self._cand_row(cid, kid)
        owner, ts = CURRENT_ACTOR.get(), now()
        data = crypto.encrypt_json({k: payload.get(k) for k in ('decision', 'rationale', 'references', 'follow_up', 'factors')})
        with self.db.tx() as c:
            self._require_open(cid)
            if 'expected_decision_id' in payload:
                latest = c.execute('SELECT MAX(id) FROM decisions WHERE candidate_id=?', (kid,)).fetchone()[0]
                if latest != payload['expected_decision_id']:
                    raise Invalid('A decision changed. Refresh the case before saving your draft.')
            if owner:
                c.execute('INSERT INTO team_drafts(candidate_id,owner,updated_at,data) VALUES(?,?,?,?) '
                          'ON CONFLICT(candidate_id,owner) DO UPDATE SET updated_at=excluded.updated_at, data=excluded.data',
                          (kid, owner, ts, data))
            else:
                c.execute('INSERT INTO drafts(candidate_id,updated_at,data) VALUES(?,?,?) ON CONFLICT(candidate_id) '
                          'DO UPDATE SET updated_at=excluded.updated_at, data=excluded.data', (kid, ts, data))
        return dict(saved_at=ts)

    FACTORS = {'photo': ('Match', 'Mismatch', 'Not available'), 'context': ('Supports a match', 'Against a match', 'Unclear')}

    def save_decision(self, cid, kid, decision, rationale, references=None, follow_up='', reused_clearance=None,
                      factors=None, expected_decision_id=..., expected_revision=None, *, _transaction=None, _automatic=None):
        r = self._cand_row(cid, kid)
        if expected_revision is not None and expected_revision != hashlib.sha256(r['data']).hexdigest():
            raise Invalid('The evidence changed while you were reviewing it. Keep your notes and reload the case before deciding.')
        if self._case_row(cid)['status'] == 'Closed':
            raise Invalid('Reopen this case before recording a new decision.')
        if decision not in DECISIONS:
            raise Invalid('Unknown decision')
        rationale = (rationale or '').strip()
        if decision != 'Pending Review' and len(rationale) < MIN_RATIONALE:
            raise Invalid(f'A supporting rationale of at least {MIN_RATIONALE} characters is required for this decision.')
        if references is not None and (not isinstance(references, list) or not all(isinstance(v, str) for v in references)):
            raise Invalid('Evidence references must be text entries.')
        if _automatic and (decision!='False Positive' or _transaction is None):
            raise Invalid('Automatic actions must use the resolution policy.')
        if decision == 'Positive Match' and not any(v.strip() for v in references or []):
            raise Invalid('Cite the evidence used to confirm the identity.')
        prev = self.db.one('SELECT id FROM decisions WHERE candidate_id=? ORDER BY id DESC LIMIT 1', (kid,))
        if expected_decision_id is not ... and (prev and prev['id']) != expected_decision_id:
            raise Invalid('A newer decision was saved. Reload the hit to review it. Your own draft is preserved.')
        cand = _dec(r)
        snapshot = dict(preliminary=cand.get('assessment', {}).get('preliminary'), provider_classification=cand.get('provider_classification'))
        reason = self.review_reason(decision, self._case_row(cid)['risk_level'])
        review_status = 'Awaiting supervisor approval' if reason else 'Not required'
        case = self._case_row(cid)
        with (self.db.tx() if _transaction is None else nullcontext(_transaction)) as c:
            # Another analyst may have edited the evidence or recorded a decision while the form was open.
            live = self._cand_row(cid, kid)
            latest = c.execute('SELECT id,decision FROM decisions WHERE candidate_id=? ORDER BY id DESC LIMIT 1', (kid,)).fetchone()
            if (self._case_row(cid)['status'] == 'Closed' or live['state'] != 'active' or live['data'] != r['data'] or self._case_row(cid)['data'] != case['data']
                    or (latest and latest['id']) != (prev and prev['id'])):
                raise Invalid('This hit was updated. Reload the case before saving a decision.')
            if reused_clearance is not None:
                pc = self.clearances.find(_dec(case), dict(cand, id=kid))
                if (not pc or pc['id'] != reused_clearance or pc['status'] != 'unchanged'
                        or (latest and latest['decision'] != 'Pending Review') or decision != 'False Positive'):
                    raise Invalid('The earlier clearance cannot be reused. Reload the hit and review the current evidence.')
            cur = c.execute('INSERT INTO decisions(case_id,candidate_id,decision,analyst,created_at,supersedes_id,review_status,data) VALUES(?,?,?,?,?,?,?,?)',
                            (cid, kid, decision, analyst(), now(), prev['id'] if prev else None, review_status,
                             crypto.encrypt_json(dict(rationale=rationale, references=references or [], follow_up=follow_up, context=snapshot, automatic=_automatic,
                                                      review_reason=reason, reused_clearance=reused_clearance,
                                                      factors={k: v for k, v in (factors or {}).items() if k in self.FACTORS and v in self.FACTORS[k]}))))
            if CURRENT_ACTOR.get():
                c.execute('DELETE FROM team_drafts WHERE candidate_id=? AND owner=?', (kid, analyst()))
            else:
                c.execute('DELETE FROM drafts WHERE candidate_id=?', (kid,))
            if decision == 'False Positive' and not _automatic:
                k = dict(cand, id=kid)
                doc = c.execute('SELECT data FROM documents WHERE id=?', (r['document_id'],)).fetchone() if r['document_id'] else None
                self.clearances.record(c, cid, case['ref'], _dec(case), k, cur.lastrowid, rationale,
                                       document=_dec(doc).get('filename') if doc else None)
            else:
                self.clearances.supersede(c, kid)
            self.touch(c, cid)
            self.db.audit('decision.saved', cid, {'candidate_id': kid, 'decision': decision, 'decision_id': cur.lastrowid,
                                                  'supersedes': prev['id'] if prev else None, 'review_status': review_status,
                                                  'review_reason': reason, 'reused_clearance': reused_clearance, 'automatic':bool(_automatic)}, conn=c)
        if _transaction is not None:
            return review_status
        return self.get_candidate(cid, kid)

    def review_snapshot(self, cid, ks):
        case = self._case_row(cid)
        items = [(k['id'], k['review_revision'], (k['decision'] or {}).get('id'),
                  (k['decision'] or {}).get('review_status'), (k['prior_clearance'] or {}).get('id'),
                  k['triage']['action'], k['finding_count'], bool(k['draft'])) for k in ks]
        return crypto.mac(json.dumps([cid, analyst(), case['risk_level'], hashlib.sha256(case['data']).hexdigest(),
                                      items, self.four_eyes()], sort_keys=True).encode())

    def _review_batch(self, c, cid, data):
        self._require_open(cid)
        ks = self.list_candidates(cid)
        if data.get('snapshot') != self.review_snapshot(cid, ks):
            raise Invalid('The case or review policy changed. Reload the case before continuing.')
        busy = {r[0] for r in c.execute('SELECT candidate_id FROM team_drafts UNION SELECT candidate_id FROM drafts')}
        return {k['id']: k for k in ks if k['id'] not in busy}

    def _date_keys(self, cid, ks):
        from collections import Counter
        refs = {k['id']: str(k['attributes']['reference_id'][0]['value']).strip() for k in ks
                if len(k['attributes'].get('reference_id', [])) == 1 and k['document_id']}
        counts = Counter(refs.values())
        return {crypto.mac(f"birth-evidence|{cid}|{k['id']}|{k['review_revision']}".encode()): (k, refs[k['id']])
                for k in ks if k['id'] in refs and counts[refs[k['id']]] == 1
                and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.:/-]{0,100}', refs[k['id']])
                and not k['attributes'].get('dob') and not k['draft'] and not k['review']['complete']
                and (k['decision'] or {}).get('decision') in (None, 'Pending Review', 'Insufficient Information')
                and (k['decision'] or {}).get('review_status') in (None, 'Not required', 'Approved')}

    def date_sheet(self, cid):
        import csv, io
        self._require_open(cid)
        if self._profile(cid).get('subject_type') != 'individual':
            raise Invalid('Date of birth checks are for individual customers.')
        keys = self._date_keys(cid, self.list_candidates(cid))
        if not keys:
            raise Invalid('No records with a unique source reference are missing a date of birth.')
        buf = io.StringIO()
        out = csv.writer(buf)
        out.writerow(['Record', 'Reference', 'Birth_date', 'Source', 'Key'])
        for token, (k, ref) in keys.items():
            out.writerow([k['seq'], 'ref-' + ref, '', '', 'key-' + token])
        self.db.audit('triage.sheet_exported', cid, dict(count=len(keys)))
        return buf.getvalue()

    def compare_dates(self, cid, data):
        import csv, io
        content = data.get('csv')
        if not isinstance(content, str) or not content or len(content) > 4000000:
            raise Invalid('Choose a completed CSV template smaller than 4 MB.')
        content = content.lstrip('\ufeff')
        try:
            rows = list(csv.reader(io.StringIO(content), delimiter=';' if ';' in content.splitlines()[0] else ',', strict=True))
        except (csv.Error, IndexError):
            raise Invalid('Cannot read the CSV. Use a fresh template and save it as UTF-8.')
        if not rows or rows[0] != ['Record','Reference','Birth_date','Source','Key']:
            raise Invalid('Keep all five column headings in the original order.')
        with self.db.tx() as c:
            records = self._review_batch(c, cid, data)
            profile = self._profile(cid)
            if profile.get('subject_type') != 'individual':
                raise Invalid('Date of birth checks are for individual customers.')
            keys = self._date_keys(cid, self.list_candidates(cid))
            preview = []
            updates = {}
            for n, row in enumerate(rows[1:], 2):
                if not any(row):
                    continue
                if len(row) != 5:
                    raise Invalid(f'Check the five columns on row {n}.')
                seq, ref, dob, source, token = (x.strip() for x in row)
                if not dob and not source:
                    continue
                k, code = keys.get(token.removeprefix('key-'), (None, None))
                if (not k or k['id'] not in records or ref != 'ref-' + code or seq != str(k['seq'])
                        or k['id'] in updates):
                    raise Invalid(f'Row {n} has a duplicate, changed or ineligible record. Download a fresh template.')
                if (not re.fullmatch(r'\d{4}-\d{2}-\d{2}', dob) or not triage._date(dob)
                        or not 8 <= len(source) <= 500 or source.startswith(('=', '+', '-', '@'))):
                    raise Invalid(f'Row {n} needs a valid YYYY-MM-DD birth date and a source reference of 8 to 500 characters.')
                cand = _dec(self._cand_row(cid, k['id']))
                cand['attributes']['dob'] = [dict(value=dob, source='analyst-verified', evidence=source,
                   added_by=analyst(), added_at=now(), provider_reference=code)]
                cand.setdefault('history', []).append(dict(ts=now(), by=analyst(), op='added', key='dob', reason=source))
                assessment = engine.assess(profile, cand)
                status = next(r['status'] for r in assessment['attributes'] if r['key']=='dob')
                preview.append(dict(seq=k['seq'], name=k['name'], dob=dob, source=source, status=status))
                updates[k['id']] = cand
            if not updates:
                raise Invalid('Add at least one birth date and its source. Leave both blank for unknown dates.')
            token = crypto.mac((data['snapshot'] + content).encode())
            if data.get('confirm') is not True:
                return dict(rows=preview, token=token)
            if data.get('token') != token:
                raise Invalid('Preview this file again before importing it.')
            for kid, cand in updates.items():
                self._save_candidate(c, kid, cand, 'candidate.birth_evidence', cid, dict(field='dob'))
        return dict(count=len(updates))

    def review_group(self, cid, data):
        """One analyst action, an independent audited decision and policy check per record."""
        action = data.get('action')
        ids = data.get('ids')
        if (action not in ('reuse', 'verify_dob', 'request') or not isinstance(ids, list) or not ids
                or any(type(i) is not int for i in ids) or len(set(ids)) != len(ids) or data.get('confirm') is not True):
            raise Invalid('Select the records and confirm the group action.')
        note = str(data.get('rationale') or '').strip()
        source = str(data.get('source') or '').strip()
        if len(note) < MIN_RATIONALE or len(note) > 4000:
            raise Invalid('Explain why the action applies to every selected record in 20 to 4,000 characters.')
        if action == 'verify_dob' and not 8 <= len(source) <= 500:
            raise Invalid('Cite the independent source used to verify the identity differences.')
        waiting = 0
        with self.db.tx() as c:
            records = self._review_batch(c, cid, data)
            for i in ids:
                if i not in records or records[i]['triage']['action'] != action:
                    raise Invalid('A record is ineligible or has an open draft. Reload and check the selection.')
            for i in ids:
                k = records[i]
                pc = k['prior_clearance'] or {}
                refs = [f"{k.get('document_name') or 'Manual entry'} • record #{k['seq']}"]
                if k['pages']:
                    refs[0] += ' • p. ' + ', '.join(map(str, k['pages']))
                rationale = note
                if action == 'reuse':
                    refs.append(f"Case {pc['case_ref']} • decision #{pc['decision_id']}")
                    rationale += f" Unchanged record. Earlier reasons: {pc['rationale']}"
                elif action == 'verify_dob':
                    item = k['attributes']['dob'][0]
                    refs.extend([source, item['evidence']])
                    rationale += f" Verified dates of birth differ. Customer {self._profile(cid)['dob']}, listed person {item['value']}."
                else:
                    rationale += ' Identity remains unresolved. ' + k['triage']['detail']
                status = self.save_decision(cid, i, 'Insufficient Information' if action == 'request' else 'False Positive',
                         rationale, refs, note if action == 'request' else '', pc['id'] if action == 'reuse' else None,
                         expected_decision_id=(k['decision'] or {}).get('id'), expected_revision=k['review_revision'],
                         _transaction=c)
                waiting += status == 'Awaiting supervisor approval'
            self.db.audit('triage.group_reviewed', cid, dict(method=action, ids=ids, awaiting=waiting), conn=c)
        return dict(count=len(ids), awaiting=waiting, excluded=0 if action == 'request' else len(ids) - waiting)

    def review_reason(self, decision, risk_level):
        """Why this decision needs a second person, or None. Risk-based mode: high-risk customers and serious outcomes always,
        low-risk false positives as a random quality sample."""
        fe = self.four_eyes()
        if not fe['enabled'] or decision == 'Pending Review':
            return None
        if not fe.get('risk_based'):
            return 'Decision type' if decision in fe['decisions'] else None
        if risk_level == 'High':
            return 'High-risk customer'
        if decision == 'False Positive':
            rate = max(0, min(100, int(fe.get('sample_rate') or 0)))
            return f'Random quality sample ({rate}%)' if rate and secrets.randbelow(100) < rate else None
        return 'Decision type' if decision in fe['decisions'] else None

    def reuse_clearance(self, cid, kid, clearance_id):
        """Analyst confirms that an earlier clearance of the same listed record still applies (record unchanged)."""
        k = self.get_candidate(cid, kid)
        pc = k.get('prior_clearance')
        if not pc or pc['id'] != clearance_id:
            raise Invalid('This clearance does not apply to this alert any more. Review the record.')
        if pc['status'] != 'unchanged':
            raise Invalid('Clearance conditions have changed (' + ', '.join(pc['changed']) + '). Review this hit again.')
        when = pc['cleared_at'][:10]
        rationale = (f"Previously excluded on {when} by {pc['cleared_by']} in case {pc['case_ref']} (decision #{pc['decision_id']}). "
                     f"The listed record's identifying details are unchanged since then, and I confirm the earlier reasons still apply. "
                     f"Earlier reasons: {pc['rationale'] or '—'}")
        out = self.save_decision(cid, kid, 'False Positive', rationale, reused_clearance=clearance_id)
        self.db.audit('clearance.reused', cid, {'candidate_id': kid, 'clearance_id': clearance_id})
        return out

    def reuse_all_clearances(self, cid):
        done, skipped = [], []
        for k in self.list_candidates(cid):
            pc = k.get('prior_clearance')
            if k['decision'] and k['decision']['decision'] != 'Pending Review':
                continue
            if pc and pc['status'] == 'unchanged':
                self.reuse_clearance(cid, k['id'], pc['id']); done.append(k['id'])
            elif pc:
                skipped.append(k['id'])
        return dict(reused=done, changed=skipped, case=self.get_case(cid))

    # ------------------------------------------------- four-eyes supervisor review
    def four_eyes(self):
        return {**FOUR_EYES_DEFAULT, **(self.db.get_setting('four_eyes', {}) or {})}

    def set_four_eyes(self, enabled, decisions, risk_based=None, sample_rate=None):
        decisions = [d for d in decisions if d in DECISIONS and d != 'Pending Review']
        if enabled and not self.list_supervisors():
            raise Invalid('Add at least one supervisor (name + PIN) before enabling supervisor approval.')
        cur = self.four_eyes()
        rb = cur.get('risk_based') if risk_based is None else bool(risk_based)
        rate = cur.get('sample_rate') if sample_rate is None else int(sample_rate)
        if not 0 <= rate <= 100:
            raise Invalid('The quality-sample rate must be between 0 and 100 %.')
        self.db.set_setting('four_eyes', dict(enabled=bool(enabled), decisions=decisions, risk_based=rb, sample_rate=rate))
        self.db.audit('four_eyes.updated', None, {'enabled': bool(enabled), 'decisions': decisions, 'risk_based': rb, 'sample_rate': rate})
        return self.four_eyes()

    @staticmethod
    def _pin_hash(pin, salt):
        return hashlib.pbkdf2_hmac('sha256', pin.encode(), bytes.fromhex(salt), 240_000).hex()

    def list_supervisors(self):
        return [dict(name=x['name'], added_at=x.get('added_at')) for x in self.db.get_setting('supervisors', []) or []]

    def add_supervisor(self, name, pin):
        name = ' '.join(str(name or '').split())
        if len(name) < 2:
            raise Invalid('Enter the supervisor name.')
        if len(pin or '') < 6:
            raise Invalid('The PIN must have at least 6 characters.')
        sups = [x for x in self.db.get_setting('supervisors', []) or [] if x['name'].casefold() != name.casefold()]
        salt = secrets.token_hex(16)
        sups.append(dict(name=name, salt=salt, hash=self._pin_hash(pin, salt), added_at=now()))
        self.db.set_setting('supervisors', sups)
        self.db.audit('supervisor.added', None, {'supervisor': name})

    def remove_supervisor(self, name):
        sups = [x for x in self.db.get_setting('supervisors', []) or [] if x['name'] != name]
        self.db.set_setting('supervisors', sups)
        self.db.audit('supervisor.removed', None, {'supervisor': name})

    def review_decision(self, cid, decision_id, supervisor, pin, outcome, comment=''):
        if outcome not in ('Approved', 'Returned to analyst'):
            raise Invalid('Outcome must be Approved or Returned to analyst')
        d = self.db.one('SELECT * FROM decisions WHERE id=? AND case_id=?', (decision_id, cid))
        if not d:
            raise NotFound('Decision not found in this case')
        if d['review_status'] != 'Awaiting supervisor approval':
            raise Invalid('This decision is not awaiting supervisor approval.')
        latest = self.db.one('SELECT id FROM decisions WHERE candidate_id=? ORDER BY id DESC LIMIT 1', (d['candidate_id'],))
        if latest['id'] != decision_id:
            raise Invalid('A newer decision exists for this candidate; review that one instead.')
        fails = [t for t in _pin_failures.get(supervisor, []) if time.time() - t < 600]
        if len(fails) >= 5:
            raise Invalid('Too many incorrect PIN attempts. Try again in 10 minutes.')
        sup = next((x for x in self.db.get_setting('supervisors', []) or [] if x['name'] == supervisor), None)
        if not sup or not hmac.compare_digest(sup['hash'], self._pin_hash(pin or '', sup['salt'])):
            _pin_failures[supervisor] = fails + [time.time()]
            self.db.audit('supervisor.pin_failed', cid, {'decision_id': decision_id})
            raise Invalid('Supervisor name or PIN is incorrect.')
        _pin_failures.pop(supervisor, None)
        auto = _dec(d).get('automatic') or {}
        if supervisor.casefold() in {who.casefold() for who in auto.get('verified_by',[])}:
            raise Invalid('Choose a reviewer who did not verify the source or customer evidence.')
        if supervisor.casefold() == d['analyst'].casefold():
            raise Invalid('Four-eyes rule: the supervisor must be a different person from the analyst who made the decision.')
        if outcome == 'Returned to analyst' and len((comment or '').strip()) < 10:
            raise Invalid('Explain why the decision is returned (at least 10 characters).')
        with self.db.tx() as c:
            live = c.execute('SELECT id, review_status FROM decisions WHERE candidate_id=? ORDER BY id DESC LIMIT 1',
                             (d['candidate_id'],)).fetchone()
            if not live or live['id'] != decision_id or live['review_status'] != 'Awaiting supervisor approval':
                raise Invalid('This decision was updated or reviewed. Refresh the case before continuing.')
            c.execute('INSERT INTO decision_reviews(decision_id,case_id,supervisor,outcome,created_at,data) VALUES(?,?,?,?,?,?)',
                      (decision_id, cid, supervisor, outcome, now(), crypto.encrypt_json(dict(comment=comment))))
            c.execute('UPDATE decisions SET review_status=? WHERE id=?', (outcome, decision_id))
            self.touch(c, cid)
            self.db.audit('decision.reviewed', cid, {'decision_id': decision_id, 'outcome': outcome, 'supervisor': supervisor}, conn=c)
        return self.get_candidate(cid, d['candidate_id'])

    # --------------------------------------------------------------- findings
    @staticmethod
    def _norm_url(u):
        try:
            p = urlsplit(u.strip())
            return urlunsplit((p.scheme.lower(), (p.hostname or '').lower().removeprefix('www.'), p.path.rstrip('/'), p.query, ''))
        except ValueError:
            return u

    def add_finding(self, cid, data, candidate_id=None, simulated=False, conn=None):
        self._case_row(cid)
        if candidate_id:
            self._cand_row(cid, candidate_id)
        url = data.get('url') or ''
        if url and not re.match(r'^https?://', url):
            raise Invalid('Only http(s) URLs can be recorded')
        verification = data.get('verification') or ('Search snippet only' if data.get('source_type') in ('Search result', 'News search', 'Encyclopedia') else 'Unverified claim')
        if verification not in VERIFICATION:
            raise Invalid('Unknown verification status')
        key = hashlib.sha256((self._norm_url(url) or (data.get('title', '') + data.get('source', ''))).encode()).hexdigest()[:32]
        payload = {k: data.get(k) for k in ('title', 'publisher', 'url', 'published_at', 'date_type', 'retrieved_at', 'query', 'extract',
                                             'source', 'source_type', 'analyst_comment', 'topic', 'legal_stage', 'relevance', 'provenance')}
        payload['retrieved_at'] = payload.get('retrieved_at') or now()
        payload['provenance'] = payload.get('provenance') or [dict(source=payload.get('source'), query=payload.get('query'), retrieved_at=payload['retrieved_at'])]
        ts = now()

        def write(c):
            self.resolution.invalidate(self,c,cid,'A new research finding requires a fresh review.')
            existing = c.execute('SELECT id, data FROM findings WHERE case_id=? AND candidate_id IS ? AND dedupe_key=?', (cid, candidate_id, key)).fetchone()
            if existing:
                d = _dec(existing)
                prov = d.setdefault('provenance', [])
                prov.append(dict(source=payload.get('source'), query=payload.get('query'), retrieved_at=payload['retrieved_at']))
                c.execute('UPDATE findings SET data=?, updated_at=? WHERE id=?', (crypto.encrypt_json(d), ts, existing['id']))
                return existing['id'], False
            cur = c.execute('INSERT INTO findings(case_id,candidate_id,verification,is_simulated,dedupe_key,created_at,updated_at,data) VALUES(?,?,?,?,?,?,?,?)',
                            (cid, candidate_id, verification, int(simulated), key, ts, ts, crypto.encrypt_json(payload)))
            return cur.lastrowid, True
        if conn is not None:
            return write(conn)
        with self.db.tx() as c:
            fid, new = write(c)
            self.touch(c, cid)
            self.db.audit('finding.added' if new else 'finding.duplicate_merged', cid, {'finding_id': fid, 'candidate_id': candidate_id, 'simulated': simulated}, conn=c)
        return fid

    def list_findings(self, cid, candidate_id=None):
        sql = 'SELECT * FROM findings WHERE case_id=?' + (' AND candidate_id=?' if candidate_id else '') + ' ORDER BY id DESC'
        args = (cid, candidate_id) if candidate_id else (cid,)
        out = []
        for r in self.db.query(sql, args):
            out.append(dict(id=r['id'], candidate_id=r['candidate_id'], verification=r['verification'], is_simulated=bool(r['is_simulated']),
                            created_at=r['created_at'], updated_at=r['updated_at'], **_dec(r)))
        return out

    def update_finding(self, cid, fid, verification=None, analyst_comment=None, legal_stage=None, candidate_id=-1):
        r = self.db.one('SELECT * FROM findings WHERE id=? AND case_id=?', (fid, cid))
        if not r:
            raise NotFound('Finding not found in this case')
        d = _dec(r)
        hist = d.setdefault('history', [])
        hist.append(dict(ts=now(), by=analyst(), verification=r['verification'], comment=d.get('analyst_comment')))
        if verification:
            if verification not in VERIFICATION:
                raise Invalid('Unknown verification status')
            if verification == 'Verified original source' and not d.get('url'):
                raise Invalid('A finding can only be marked as a verified original source when it has a source URL.')
        if analyst_comment is not None:
            d['analyst_comment'] = analyst_comment
        if legal_stage is not None:
            d['legal_stage'] = legal_stage
        cand = r['candidate_id']
        if candidate_id != -1:
            if candidate_id:
                self._cand_row(cid, candidate_id)
            cand = candidate_id or None
        with self.db.tx() as c:
            c.execute('UPDATE findings SET verification=?, candidate_id=?, data=?, updated_at=? WHERE id=?',
                      (verification or r['verification'], cand, crypto.encrypt_json(d), now(), fid))
            self.db.audit('finding.updated', cid, {'finding_id': fid, 'verification': verification or r['verification']}, conn=c)

    # -------------------------------------------------------------- runs/tasks
    def save_run(self, cid, kind, status, data, started_at, finished_at=None):
        with self.db.tx() as c:
            cur = c.execute('INSERT INTO runs(case_id,kind,status,started_at,finished_at,data) VALUES(?,?,?,?,?,?)',
                            (cid, kind, status, started_at, finished_at or now(), crypto.encrypt_json(data)))
            if cid:
                self.touch(c, cid)
            if cid and kind in ('sanctions','local_sources') and (not data.get('complete') or data.get('results')):
                self.resolution.invalidate(self,c,cid,'Updated list checks need attention.')
            self.db.audit('run.' + kind, cid, {'run_id': cur.lastrowid, 'status': status}, conn=c)
        return cur.lastrowid

    def list_runs(self, cid, kind=None):
        sql = 'SELECT * FROM runs WHERE case_id=?' + (' AND kind=?' if kind else '') + ' ORDER BY id DESC'
        return [dict(id=r['id'], kind=r['kind'], status=r['status'], started_at=r['started_at'], finished_at=r['finished_at'], **_dec(r))
                for r in self.db.query(sql, (cid, kind) if kind else (cid,))]

    def add_task(self, cid, title, due=None):
        self._case_row(cid)
        if not title or not title.strip():
            raise Invalid('Task title required')
        if due:
            date.fromisoformat(due)
        with self.db.tx() as c:
            cur = c.execute('INSERT INTO tasks(case_id,due,done,created_at,data) VALUES(?,?,?,?,?)', (cid, due or None, 0, now(), crypto.encrypt_json(dict(title=title.strip(), by=analyst()))))
            self.db.audit('task.added', cid, {'task_id': cur.lastrowid}, conn=c)
        return cur.lastrowid

    def set_task(self, cid, tid, done):
        if not self.db.one('SELECT id FROM tasks WHERE id=? AND case_id=?', (tid, cid)):
            raise NotFound('Task not found')
        with self.db.tx() as c:
            c.execute('UPDATE tasks SET done=? WHERE id=?', (int(bool(done)), tid))
            self.db.audit('task.updated', cid, {'task_id': tid, 'done': bool(done)}, conn=c)

    def list_tasks(self, cid=None):
        rows = self.db.query('SELECT * FROM tasks' + (' WHERE case_id=?' if cid else '') + ' ORDER BY done, due', (cid,) if cid else ())
        return [dict(id=r['id'], case_id=r['case_id'], due=r['due'], done=bool(r['done']), created_at=r['created_at'], **_dec(r)) for r in rows]

    # -------------------------------------------------------------- dashboard
    def dashboard(self):
        cases = self.list_cases()
        today = date.today()
        by_decision = {k: [] for k in DECISIONS}
        pending, prelim, approval = [], {k: 0 for k in engine.PRELIMINARY}, []
        awaiting = [c for c in cases if c['status'] == 'Awaiting information']
        for c in cases:
            for k in self.list_candidates(c['id']):
                d = k['decision']['decision'] if k['decision'] else 'Pending Review'
                item = dict(case_id=c['id'], case_ref=c['ref'], candidate_id=k['id'], name=k['name'], is_demo=c['is_demo'])
                if d in ('Positive Match', 'False Positive', 'Possible Match'):
                    if k['review']['group'] != 'followup':
                        by_decision.setdefault(d, []).append(item)
                else:
                    by_decision.setdefault(d, []).append(item)
                    if k['review']['label'] == 'Possible Match':
                        by_decision['Possible Match'].append(item)
                if d == 'Pending Review':
                    pending.append(item)
                if k['decision'] and k['decision'].get('review_status') == 'Awaiting supervisor approval':
                    approval.append(item)
                prelim[k['assessment']['preliminary']['key']] += 1
        upcoming = sorted([dict(case_id=c['id'], ref=c['ref'], name=c['profile'].get('full_name'), review_due=c['review_due'],
                                overdue=date.fromisoformat(c['review_due']) < today)
                           for c in cases if c['review_due'] and date.fromisoformat(c['review_due']) <= today + timedelta(days=60) and c['status'] != 'Closed'],
                          key=lambda x: x['review_due'])
        active = [c for c in cases if c['status'] != 'Closed']
        unverified = self.db.one("SELECT COUNT(*) n FROM findings WHERE verification!='Verified original source'")['n']
        verified = self.db.one("SELECT COUNT(*) n FROM findings WHERE verification='Verified original source'")['n']
        return dict(
            active_cases=[dict(id=c['id'], ref=c['ref'], name=c['profile'].get('full_name'), status=c['status'], is_demo=c['is_demo'],
                               updated_at=c['updated_at'], candidates=c['candidate_count']) for c in active],
            pending_reviews=pending, confirmed=by_decision['Positive Match'], possible=by_decision['Possible Match'],
            excluded=by_decision['False Positive'], escalated=by_decision['Escalated'], insufficient=by_decision['Insufficient Information'],
            awaiting=[dict(id=c['id'], ref=c['ref'], name=c['profile'].get('full_name')) for c in awaiting],
            upcoming_reviews=upcoming, preliminary=prelim,
            recent=[dict(id=c['id'], ref=c['ref'], name=c['profile'].get('full_name'), status=c['status'], updated_at=c['updated_at'], is_demo=c['is_demo']) for c in cases[:8]],
            findings=dict(verified=verified, unverified=unverified), awaiting_approval=approval,
        )

    def audit_log(self, cid=None, limit=500):
        rows = self.db.query('SELECT * FROM audit' + (' WHERE case_id=?' if cid else '') + ' ORDER BY id DESC LIMIT ?', ((cid, limit) if cid else (limit,)))
        return [dict(r) for r in rows]
