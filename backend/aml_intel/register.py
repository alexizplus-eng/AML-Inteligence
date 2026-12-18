"""Customer register: the firm's KYC records, imported from a CSV or Excel export of the back office, so an analyst can load a
customer by account number instead of retyping it.

Each row is stored encrypted. The account number is found through a keyed fingerprint (HMAC), never stored in clear text in
an index. Nothing in the register is ever sent anywhere; the audit trail records counts and fingerprints only.
Use fictional data until your organisation has approved holding real customer data in the application.
"""
import csv
import io
import re

from .security import crypto
from .storage.db import now

MAX_BYTES = 10 * 1024 * 1024
MAX_ROWS = 100_000

# Column names accepted in the import file (case, spaces and punctuation ignored).
COLUMNS = {
    'customer_ref': ('account', 'accountid', 'accountnumber', 'accountno', 'customerid', 'customerref', 'customerreference', 'customernumber',
                     'clientid', 'clientnumber', 'clientref', 'login', 'mt4login', 'mt5login'),
    'full_name': ('name', 'fullname', 'customername', 'clientname', 'legalname', 'companyname'),
    'first_name': ('firstname', 'givenname', 'forename'),
    'last_name': ('lastname', 'surname', 'familyname'),
    'dob': ('dob', 'dateofbirth', 'birthdate', 'birthday'),
    'place_of_birth': ('placeofbirth', 'birthplace', 'countryofbirth'),
    'nationalities': ('nationality', 'nationalities', 'citizenship'),
    'residence_country': ('country', 'countryofresidence', 'residence', 'residencecountry', 'residentcountry'),
    'gender': ('gender', 'sex'),
    'occupation': ('occupation', 'profession', 'job', 'jobtitle', 'employmentstatus'),
    'employer': ('employer', 'company', 'employername'),
    'address': ('address', 'residentialaddress', 'fulladdress'),
    'id_number': ('idnumber', 'nationalid', 'passport', 'passportnumber', 'documentnumber', 'nric', 'identitynumber'),
    'id_type': ('idtype', 'documenttype', 'identitydocumenttype'),
    'subject_type': ('type', 'customertype', 'clienttype', 'subjecttype', 'entitytype'),
    'registration_number': ('registrationnumber', 'companynumber', 'regno'),
    'jurisdiction': ('jurisdiction', 'countryofincorporation', 'incorporationcountry'),
    'incorporation_date': ('incorporationdate', 'dateofincorporation'),
    'risk_level': ('risk', 'risklevel', 'riskrating', 'riskscore', 'riskcategory'),
}
_LOOKUP = {alias: field for field, aliases in COLUMNS.items() for alias in aliases}
ID_TYPES = {'passport': 'Passport', 'national id': 'National ID', 'nric': 'National ID', 'id card': 'National ID',
            'residence permit': 'Residence permit', 'tax id': 'Tax ID'}


class RegisterError(ValueError):
    pass


def _col(h):
    return _LOOKUP.get(re.sub(r'[^a-z0-9]', '', str(h or '').casefold()))


def norm_account(v):
    return re.sub(r'[\s\-/.]', '', str(v or '')).upper()


def account_key(v):
    return crypto.mac(('aml-intel-account-v1|' + norm_account(v)).encode('utf-8'))


def _rows(filename, data):
    name = (filename or '').lower()
    if name.endswith(('.xlsx', '.xlsm')):
        from openpyxl import load_workbook
        wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        ws = wb.worksheets[0]
        for row in ws.iter_rows(values_only=True):
            yield ['' if v is None else (v.date().isoformat() if hasattr(v, 'date') and hasattr(v, 'hour') else str(v)) for v in row]
        return
    if not name.endswith(('.csv', '.txt')):
        raise RegisterError('Use a CSV or Excel (.xlsx) file.')
    text = data.decode('utf-8-sig', errors='replace')
    try:
        dialect = csv.Sniffer().sniff(text[:5000], delimiters=',;\t|')
    except csv.Error:
        dialect = csv.excel
    yield from csv.reader(io.StringIO(text), dialect)


def _clean(v, limit=300):
    return ' '.join(str(v or '').split())[:limit]


def _risk(v):
    t = str(v or '').strip().casefold()
    if not t:
        return None
    if t in ('high', 'h', '3', 'high risk') or t.startswith('high'):
        return 'High'
    if t in ('medium', 'med', 'm', '2', 'medium risk') or t.startswith('med'):
        return 'Medium'
    if t in ('low', 'l', '1', 'low risk') or t.startswith('low'):
        return 'Low'
    return None


def to_profile(rec):
    """Register record → case profile (same fields as New Investigation)."""
    st = 'corporate' if str(rec.get('subject_type', '')).casefold() in ('corporate', 'company', 'entity', 'legal entity', 'business', 'organisation', 'organization') else 'individual'
    p = {'subject_type': st}
    name = rec.get('full_name') or ' '.join(x for x in (rec.get('first_name'), rec.get('last_name')) if x)
    if name:
        p['full_name'] = name
    for f in ('customer_ref', 'dob', 'place_of_birth', 'nationalities', 'residence_country', 'gender', 'occupation', 'employer', 'address',
              'registration_number', 'jurisdiction', 'incorporation_date'):
        if rec.get(f):
            p[f] = rec[f]
    if st == 'corporate' and p.get('dob') and not p.get('incorporation_date'):
        p['incorporation_date'] = p.pop('dob')
    if rec.get('id_number') and st == 'individual':
        t = ID_TYPES.get(str(rec.get('id_type') or '').casefold(), 'Other' if rec.get('id_type') else 'National ID')
        p['id_numbers'] = [dict(type=t, number=rec['id_number'])]
    return p


class CustomerRegister:
    def __init__(self, db):
        self.db = db

    def import_file(self, filename, data):
        if len(data) > MAX_BYTES:
            raise RegisterError('The file is larger than 10 MB. Split it into smaller files.')
        rows = _rows(filename, data)
        try:
            header = next(rows)
        except StopIteration:
            raise RegisterError('The file is empty.')
        fields = [_col(h) for h in header]
        if 'customer_ref' not in fields:
            raise RegisterError('No account / customer number column found. Name it e.g. "Account", "Account ID" or "Customer ID".')
        if 'full_name' not in fields and not {'first_name', 'last_name'} & set(fields):
            raise RegisterError('No name column found. Name it e.g. "Name" or "Full name" (or "First name" and "Last name").')
        batch = now()
        added = updated = rejected = 0
        reasons = {}
        with self.db.tx() as c:
            for i, row in enumerate(rows):
                if i >= MAX_ROWS:
                    raise RegisterError(f'More than {MAX_ROWS:,} rows. Split the file.')
                if not any(str(v).strip() for v in row):
                    continue
                rec = {}
                for f, v in zip(fields, row):
                    if f and str(v).strip() and f not in rec:
                        rec[f] = _clean(v, 1000 if f == 'address' else 300)
                acct = norm_account(rec.get('customer_ref'))
                name = rec.get('full_name') or ' '.join(x for x in (rec.get('first_name'), rec.get('last_name')) if x)
                if not acct or len(acct) < 2:
                    rejected += 1; reasons['missing account number'] = reasons.get('missing account number', 0) + 1
                    continue
                if not name:
                    rejected += 1; reasons['missing name'] = reasons.get('missing name', 0) + 1
                    continue
                rec['customer_ref'] = rec['customer_ref'].strip()
                if 'risk_level' in rec:
                    rec['risk_level'] = _risk(rec['risk_level'])
                k = account_key(acct)
                exists = c.execute('SELECT 1 FROM customer_register WHERE account_key=?', (k,)).fetchone()
                c.execute('INSERT INTO customer_register(account_key,imported_at,batch,data) VALUES(?,?,?,?) '
                          'ON CONFLICT(account_key) DO UPDATE SET imported_at=excluded.imported_at, batch=excluded.batch, data=excluded.data',
                          (k, now(), batch, crypto.encrypt_json(rec)))
                updated += bool(exists); added += not exists
            self.db.audit('register.imported', None, {'added': added, 'updated': updated, 'rejected': rejected, 'rejection_reasons': reasons,
                                                      'columns_recognised': sorted({f for f in fields if f})}, conn=c)
        return dict(added=added, updated=updated, rejected=rejected, rejection_reasons=reasons,
                    columns=[dict(header=str(h), field=f) for h, f in zip(header, fields)], summary=self.summary())

    def lookup(self, account):
        acct = norm_account(account)
        if len(acct) < 2:
            from .services import Invalid
            raise Invalid('Enter the account or customer number.')
        r = self.db.one('SELECT * FROM customer_register WHERE account_key=?', (account_key(acct),))
        self.db.audit('register.lookup', None, {'found': bool(r), 'account_sha': account_key(acct)[:16]})
        if not r:
            return dict(found=False)
        rec = crypto.decrypt_json(r['data'])
        return dict(found=True, profile=to_profile(rec), risk_level=rec.get('risk_level'), imported_at=r['imported_at'])

    def peek(self, account):
        """Lookup without an audit record (used while reading report previews, which are audited separately)."""
        acct = norm_account(account)
        r = self.db.one('SELECT * FROM customer_register WHERE account_key=?', (account_key(acct),)) if len(acct) >= 2 else None
        if not r:
            return None
        rec = crypto.decrypt_json(r['data'])
        return dict(profile=to_profile(rec), risk_level=rec.get('risk_level'), imported_at=r['imported_at'])

    def summary(self):
        r = self.db.one('SELECT COUNT(*) n, MAX(imported_at) last FROM customer_register')
        return dict(count=r['n'], last_import=r['last'])

    def clear(self):
        with self.db.tx() as c:
            n = c.execute('DELETE FROM customer_register').rowcount
            self.db.audit('register.cleared', None, {'removed': n}, conn=c)
        return self.summary()
