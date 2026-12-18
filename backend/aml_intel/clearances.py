"""Memory of cleared hits: once an analyst excludes a listed record for a customer, the next alert on the same record
for the same customer shows that clearance and whether the listed record has changed since.

The application never closes an alert by itself. Re-using a clearance is an analyst action, allowed only when the listed
record's identifying details are unchanged, and it goes through the same review policy and audit trail as any decision.

Lookups use keyed fingerprints (HMAC with the application's audit key): customer and record identities are not stored in
clear text. The record details needed to show what changed are kept in the encrypted data column.
"""
import json
import re

from .identity import dates as _dates
from .identity.normalize import normalize_name
from .security import crypto
from .storage.db import analyst, now

# Identifying details of a listed record. A change in any of them means the earlier clearance may no longer hold.
FP_FIELDS = ('name', 'aliases', 'dob', 'place_of_birth', 'nationality', 'residence', 'gender', 'id_number', 'occupation',
             'risk_category', 'associations', 'sources', 'source_dates', 'entity_type', 'registration_number', 'lei',
             'incorporation_date', 'jurisdiction', 'address_country', 'reason_listed', 'notes')
LABELS = {'name': 'name', 'aliases': 'aliases', 'dob': 'date of birth', 'place_of_birth': 'place of birth', 'nationality': 'nationality',
          'residence': 'residence', 'gender': 'gender', 'id_number': 'ID number', 'occupation': 'occupation', 'risk_category': 'risk category',
          'associations': 'associations', 'sources': 'sources', 'source_dates': 'source dates', 'entity_type': 'entity type',
          'registration_number': 'registration number', 'lei': 'LEI', 'incorporation_date': 'incorporation date',
          'jurisdiction': 'jurisdiction', 'address_country': 'address country', 'reason_listed': 'listing reason', 'notes': 'notes'}


def _norm(v):
    return ' '.join(str(v or '').casefold().split())


def _key(kind, text):
    return crypto.mac(f'aml-intel-{kind}-v1|{text}'.encode('utf-8'))


def customer_key(profile):
    """Same customer = same internal customer reference; without one, same normalised name and date of birth."""
    ref = re.sub(r'[\s\-/.]', '', str(profile.get('customer_ref') or '')).upper()
    if ref:
        return _key('customer', 'ref:' + ref)
    dob = profile.get('dob') or profile.get('incorporation_date') or ''
    d = _dates.parse(dob) if dob else None
    dob_txt = d.label() if d and d.year else _norm(dob)
    return _key('customer', 'nd:' + normalize_name(profile.get('full_name') or '') + '|' + dob_txt)


def _values(k, field):
    if field == 'name':
        return [_norm(k.get('name'))]
    return sorted({_norm(v.get('value')) for v in (k.get('attributes') or {}).get(field, []) if _norm(v.get('value'))})


def record_key(k):
    """Same listed record = same listed name and same provider record ID(s)."""
    refs = sorted({re.sub(r'\W', '', _norm(v.get('value'))) for v in (k.get('attributes') or {}).get('reference_id', [])} - {''})
    return _key('record', normalize_name(k.get('name') or '') + '|' + ','.join(refs))


def snapshot(k):
    return {f: _values(k, f) for f in FP_FIELDS}


def fingerprint(snap):
    return _key('recordfp', json.dumps(snap, sort_keys=True, ensure_ascii=False))


def customer_fingerprint(profile):
    # A stable account reference is a lookup key, not proof the KYC details stayed the same.
    return _key('customerfp', json.dumps(profile, sort_keys=True, ensure_ascii=False))


def changed_fields(old, new):
    return [LABELS[f] for f in FP_FIELDS if (old or {}).get(f, []) != (new or {}).get(f, [])]


class Clearances:
    def __init__(self, db):
        self.db = db

    def record(self, c, case_id, case_ref, profile, k, decision_id, rationale, document=None):
        """Called inside the decision transaction when an analyst saves 'False Positive'."""
        snap = snapshot(k)
        c.execute('UPDATE clearances SET revoked=1 WHERE candidate_id=? AND revoked=0', (k['id'],))
        c.execute('INSERT INTO clearances(customer_key,record_key,record_fp,case_id,candidate_id,decision_id,analyst,created_at,data) VALUES(?,?,?,?,?,?,?,?,?)',
                  (customer_key(profile), record_key(k), fingerprint(snap), case_id, k['id'], decision_id, analyst(), now(),
                   crypto.encrypt_json(dict(snapshot=snap, customer_fp=customer_fingerprint(profile),
                                            rationale=(rationale or '')[:1500], case_ref=case_ref, listed_name=k.get('name'),
                                            document=document))))

    def supersede(self, c, candidate_id):
        """A newer decision other than 'False Positive' on the same candidate ends the clearance."""
        c.execute('UPDATE clearances SET revoked=1 WHERE candidate_id=? AND revoked=0', (candidate_id,))

    def find(self, profile, k):
        """The latest valid clearance for this customer and listed record, made on another alert. None if there is none."""
        rows = self.db.query('''SELECT cl.*, d.review_status, d.decision FROM clearances cl JOIN decisions d ON d.id=cl.decision_id
                                WHERE cl.customer_key=? AND cl.record_key=? AND cl.revoked=0 AND cl.candidate_id!=? ORDER BY cl.id DESC''',
                             (customer_key(profile), record_key(k), k['id']))
        for r in rows:
            if r['review_status'] == 'Returned to analyst' or r['decision'] != 'False Positive':
                continue
            d = crypto.decrypt_json(r['data'])
            snap = snapshot(k)
            changed = changed_fields(d.get('snapshot'), snap)
            if not d.get('customer_fp'):
                changed.append('earlier clearance needs a fresh review after upgrade')
            elif d['customer_fp'] != customer_fingerprint(profile):
                changed.append('customer profile')
            if r['review_status'] not in ('Not required', 'Approved'):
                changed.append('supervisor approval still required')
            if (k.get('assessment') or {}).get('preliminary', {}).get('key') == 'strong':
                changed.append('strong matching evidence requires individual review')
            if not changed and r['record_fp'] != fingerprint(snap):
                changed.append('record fingerprint')
            return dict(id=r['id'], cleared_by=r['analyst'], cleared_at=r['created_at'], case_id=r['case_id'], case_ref=d.get('case_ref'),
                        decision_id=r['decision_id'], review_status=r['review_status'], rationale=d.get('rationale'),
                        status='changed' if changed else 'unchanged', changed=changed)
        return None

    def get(self, clearance_id):
        r = self.db.one('SELECT * FROM clearances WHERE id=?', (clearance_id,))
        return r

    def revoke(self, clearance_id, reason):
        reason = ' '.join(str(reason or '').split())
        if len(reason) < 10:
            from .services import Invalid
            raise Invalid('Explain why this clearance must no longer be offered (at least 10 characters).')
        r = self.get(clearance_id)
        if not r:
            from .services import NotFound
            raise NotFound('Clearance not found')
        d = crypto.decrypt_json(r['data'])
        d['revoked'] = dict(by=analyst(), at=now(), reason=reason[:1000])     # the reason may name people: kept encrypted, not in the audit text
        with self.db.tx() as c:
            c.execute('UPDATE clearances SET revoked=1, data=? WHERE id=?', (crypto.encrypt_json(d), clearance_id))
            self.db.audit('clearance.revoked', r['case_id'], {'clearance_id': clearance_id, 'reason_recorded': True}, conn=c)
        return dict(revoked=clearance_id)

    def stats(self):
        return dict(active=self.db.one('SELECT COUNT(*) n FROM clearances WHERE revoked=0')['n'])
