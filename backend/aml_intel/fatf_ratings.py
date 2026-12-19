"""FATF consolidated assessment ratings (2022 Methodology) — reading FATF's Excel file, keeping every version, and reporting what changed.

FATF publishes the file at www.fatf-gafi.org/content/dam/… — a folder that FATF's robots.txt closes to automated programs, and the site
answers automated requests with a browser check. The application therefore never downloads it: a person downloads it in a browser and the
application picks it up from a watched folder (by default the Downloads folder) or from an upload, checks it, and reads it.

Official FATF information: each jurisdiction's report type (MER / FUR), report date, assessment body, the 11 effectiveness ratings
(Immediate Outcomes, HE/SE/ME/LE) and 40 technical compliance ratings (C/LC/PC/NC/N/A). The "weakness index" derived from them is the
application's own calculation (methodology below) — FATF does not publish a combined score.
"""
import hashlib
import io
import json
import re
from pathlib import Path

from .storage.db import now

FILE_PATTERN = re.compile(r'consolidated-assessment-ratings.*\.xlsx$', re.I)
MAX_BYTES = 10_000_000
IOS = [f'IO{i}' for i in range(1, 12)]
RECS = [f'R.{i}' for i in range(1, 41)]
EFF_POINTS = {'HE': 0, 'SE': 1, 'ME': 2, 'LE': 3}
TC_POINTS = {'C': 0, 'LC': 1, 'PC': 2, 'NC': 3}
NOT_APPLICABLE = {'N/A', 'NA'}
EFF_LABEL = {'HE': 'High', 'SE': 'Substantial', 'ME': 'Moderate', 'LE': 'Low'}
TC_LABEL = {'C': 'Compliant', 'LC': 'Largely compliant', 'PC': 'Partially compliant', 'NC': 'Non-compliant', 'N/A': 'Not applicable'}
IO_SHORT = {'IO1': 'Risk, policy and coordination', 'IO2': 'International cooperation', 'IO3': 'Supervision and preventive measures (financial institutions, VASPs)',
            'IO4': 'Supervision and preventive measures (DNFBPs)', 'IO5': 'Legal persons and arrangements', 'IO6': 'Financial intelligence',
            'IO7': 'ML investigation and prosecution', 'IO8': 'Confiscation', 'IO9': 'TF investigation and prosecution',
            'IO10': 'TF preventive measures and financial sanctions', 'IO11': 'Proliferation financing sanctions'}
# Recommendations a compliance team relies on most when dealing with customers from a country.
KEY_RECS = {'R.10': 'Customer due diligence', 'R.12': 'Politically exposed persons', 'R.16': 'Wire transfers', 'R.20': 'Suspicious transaction reporting',
            'R.24': 'Beneficial ownership of legal persons', 'R.25': 'Beneficial ownership of legal arrangements', 'R.6': 'Terrorist-financing sanctions',
            'R.7': 'Proliferation sanctions', 'R.15': 'New technologies / virtual assets'}
INDEX_METHOD = dict(
    title='Mutual evaluation weakness index (application calculation — not a FATF score)',
    how='Effectiveness: HE 0, SE 1, ME 2, LE 3. Technical compliance: C 0, LC 1, PC 2, NC 3 (N/A left out). '
        'Index = 100 × (60% × average effectiveness points ÷ 3 + 40% × average technical compliance points ÷ 3). '
        '0 = every rating at the best level; 100 = every rating at the lowest level. Effectiveness weighs more because it shows how well '
        'the system works in practice.',
    score='Added to the country risk score as index ÷ 5 (0 to +20 points). Countries not yet assessed under the 2022 Methodology get no '
          'points from this part — that is not a sign of low risk.',
)


class RatingsError(ValueError):
    pass


def _cell(v):
    return re.sub(r'\s+', ' ', str(v)).strip() if v is not None else ''


def parse(data, filename='file.xlsx'):
    """Read FATF's workbook. Returns dict(updated, jurisdictions[], labels{}, unrecognised[]). Treats the file as untrusted data."""
    from openpyxl import load_workbook
    from .fatf import to_code
    if not data or len(data) > MAX_BYTES:
        raise RatingsError('The file is empty or larger than 10 MB.')
    if not data[:4] == b'PK\x03\x04':
        raise RatingsError(f'“{filename}” is not an Excel (.xlsx) file.')
    try:
        wb = load_workbook(io.BytesIO(data), data_only=True)     # values only: formulas and macros are never run
    except Exception as e:  # noqa: BLE001
        raise RatingsError(f'“{filename}” could not be opened as an Excel workbook ({str(e)[:120]}).') from None
    ws = wb.worksheets[0]
    header_row, cols, updated = None, {}, None
    for r_idx, row in enumerate(ws.iter_rows(min_row=1, max_row=40, max_col=80), start=1):
        vals = [_cell(c.value) for c in row]
        for v in vals:
            m = re.match(r'Updated (\d{1,2} [A-Za-z]+ \d{4})', v)
            if m and not updated:
                from datetime import datetime
                try:
                    updated = datetime.strptime(m.group(1), '%d %B %Y').date().isoformat()
                except ValueError:
                    updated = None
        if 'IO1' in vals and 'R.40' in vals:
            header_row = r_idx
            for i, v in enumerate(vals):
                key = v.split('\n')[0].strip()
                if key.lower().startswith('jurisdiction'):
                    cols['name'] = i
                elif key.lower().startswith('report type'):
                    cols['type'] = i
                elif key.lower().startswith('report date'):
                    cols['date'] = i
                elif key.lower().startswith('assessment bod'):
                    cols['body'] = i
                elif key in IOS or key in RECS:
                    cols[key] = i
                elif key == '#upgrades':
                    cols['upgrades'] = i
                elif key == '#downgrades':
                    cols['downgrades'] = i
            break
    missing = [k for k in ['name', 'type', 'date'] + IOS + RECS if k not in cols]
    if header_row is None or missing:
        raise RatingsError('This does not look like FATF’s consolidated assessment ratings file (the rating columns IO1–IO11 and R.1–R.40 '
                           'were not found). Nothing was imported.')
    rows, unrecognised = [], []
    for row in ws.iter_rows(min_row=header_row + 1, max_col=max(cols.values()) + 1):
        name = _cell(row[cols['name']].value)
        rtype = _cell(row[cols['type']].value).upper()
        if not name or rtype not in ('MER', 'FUR'):
            if not name and rows:
                break                        # end of the table (the legend follows)
            continue
        link = row[cols['name']].hyperlink.target if row[cols['name']].hyperlink else None
        code = to_code(name)
        if not code:
            unrecognised.append(name)
        eff = {k: _cell(row[cols[k]].value).upper() or None for k in IOS}
        tc = {k: (_cell(row[cols[k]].value).upper().replace('NA', 'N/A') if _cell(row[cols[k]].value).upper() in NOT_APPLICABLE
                  else _cell(row[cols[k]].value).upper()) or None for k in RECS}
        bad = [f'{k}={v}' for k, v in eff.items() if v and v not in EFF_POINTS] + [f'{k}={v}' for k, v in tc.items() if v and v not in TC_POINTS and v != 'N/A']
        if bad:
            raise RatingsError(f'{name}: unexpected rating value(s) {", ".join(bad[:5])} — nothing was imported.')
        rd = row[cols['date']].value
        rdate = rd.strftime('%Y-%m') if hasattr(rd, 'strftime') else _cell(rd)[:10]
        rows.append(dict(name=name, code=code, link=link if link and str(link).startswith('https://www.fatf-gafi.org/') else None,
                         report_type=rtype, report_date=rdate, body=_cell(row[cols['body']].value) if 'body' in cols else '',
                         effectiveness=eff, technical=tc,
                         upgrades=row[cols['upgrades']].value if 'upgrades' in cols else None,
                         downgrades=row[cols['downgrades']].value if 'downgrades' in cols else None))
    if not rows:
        raise RatingsError('No jurisdictions were found in the file — nothing was imported.')
    labels = {}
    if len(wb.worksheets) > 1:
        for r in wb.worksheets[1].iter_rows(max_col=2, values_only=True):
            k, v = _cell(r[0]), _cell(r[1])
            if (k in IOS or k in RECS) and v:
                labels[k] = v
    return dict(updated=updated, jurisdictions=rows, labels=labels, unrecognised=unrecognised)


def weakness(j):
    e = [EFF_POINTS[v] for v in j['effectiveness'].values() if v in EFF_POINTS]
    t = [TC_POINTS[v] for v in j['technical'].values() if v in TC_POINTS]
    if not e and not t:
        return None
    ea = sum(e) / len(e) if e else 0
    ta = sum(t) / len(t) if t else 0
    w_e, w_t = (0.6, 0.4) if e and t else ((1, 0) if e else (0, 1))
    return round(100 * (w_e * ea / 3 + w_t * ta / 3))


def summary(j):
    eff, tc = j['effectiveness'], j['technical']
    return dict(low_effectiveness=[k for k, v in eff.items() if v == 'LE'], moderate=[k for k, v in eff.items() if v == 'ME'],
                non_compliant=[k for k, v in tc.items() if v == 'NC'], partially=[k for k, v in tc.items() if v == 'PC'],
                key_weak=[k for k in KEY_RECS if tc.get(k) in ('PC', 'NC')], index=weakness(j))


def compare(prev, cur, labels=None):
    """Notices between two parsed versions (prev may be None). Each: importance (high/medium/low), code, country, title, detail."""
    labels = labels or {}
    lab = lambda k: f'{k} {IO_SHORT.get(k) or labels.get(k) or KEY_RECS.get(k) or ""}'.strip().rstrip('.')
    notices = []
    p = {j['name']: j for j in (prev or {}).get('jurisdictions', [])}
    for j in cur['jurisdictions']:
        s = summary(j)
        o = p.get(j['name'])
        base = dict(code=j['code'], country=j['name'], report_type=j['report_type'], report_date=j['report_date'], link=j['link'])
        if prev is None or o is None:
            imp = 'high' if s['low_effectiveness'] or s['non_compliant'] else 'medium' if s['key_weak'] else 'low'
            det = [f'{j["report_type"]} of {j["report_date"]} by {j["body"] or "—"}; weakness index {s["index"]}/100 (application calculation).']
            if s['low_effectiveness']:
                det.append('Low effectiveness: ' + ', '.join(lab(k) for k in s['low_effectiveness']) + '.')
            if s['non_compliant']:
                det.append('Non-compliant: ' + ', '.join(lab(k) for k in s['non_compliant']) + '.')
            if s['key_weak']:
                det.append('Key recommendations rated PC/NC: ' + ', '.join(f'{k} {KEY_RECS[k]} ({j["technical"][k]})' for k in s['key_weak']) + '.')
            notices.append(dict(base, importance=imp, kind='new' if prev is not None else 'first',
                                title=(f'New in FATF’s ratings: {j["name"]}' if prev is not None else f'{j["name"]} — ratings recorded'),
                                detail=' '.join(det), changes=[], index_before=None, index_after=s['index']))
            continue
        changes = []
        for k in IOS:
            a, b = o['effectiveness'].get(k), j['effectiveness'].get(k)
            if a != b:
                d = (EFF_POINTS.get(a, 0) - EFF_POINTS.get(b, 0)) if a in EFF_POINTS and b in EFF_POINTS else 0
                changes.append(dict(item=k, label=lab(k), before=a, after=b, direction='upgrade' if d > 0 else 'downgrade' if d < 0 else 'changed'))
        for k in RECS:
            a, b = o['technical'].get(k), j['technical'].get(k)
            if a != b:
                d = (TC_POINTS.get(a, 0) - TC_POINTS.get(b, 0)) if a in TC_POINTS and b in TC_POINTS else 0
                changes.append(dict(item=k, label=lab(k), before=a, after=b, direction='upgrade' if d > 0 else 'downgrade' if d < 0 else 'changed'))
        report_changed = (o['report_type'], o['report_date']) != (j['report_type'], j['report_date'])
        if not changes and not report_changed:
            continue
        ib, ia = weakness(o), weakness(j)
        downs = [c for c in changes if c['direction'] == 'downgrade']
        ups = [c for c in changes if c['direction'] == 'upgrade']
        imp = 'high' if downs and (any(c['after'] in ('LE', 'NC') for c in downs) or any(c['item'] in KEY_RECS for c in downs)) else \
              'medium' if downs or report_changed else 'low'
        parts = []
        if report_changed:
            parts.append(f'New report: {j["report_type"]} of {j["report_date"]} (previously {o["report_type"]} of {o["report_date"]}).')
        if downs:
            parts.append('Downgraded: ' + '; '.join(f'{c["label"]} {c["before"]} → {c["after"]}' for c in downs) + '.')
        if ups:
            parts.append('Upgraded: ' + '; '.join(f'{c["label"]} {c["before"]} → {c["after"]}' for c in ups) + '.')
        parts.append(f'Weakness index {ib} → {ia} (application calculation).')
        notices.append(dict(base, importance=imp, kind='changed', title=f'{j["name"]}: {len(downs)} downgrade(s), {len(ups)} upgrade(s)'
                            + (' — new report' if report_changed else ''), detail=' '.join(parts), changes=changes, index_before=ib, index_after=ia))
    if prev is not None:
        names = {j['name'] for j in cur['jurisdictions']}
        for name, o in p.items():
            if name not in names:
                notices.append(dict(code=o['code'], country=name, report_type=o['report_type'], report_date=o['report_date'], link=o['link'],
                                    importance='medium', kind='removed', title=f'{name} is no longer in FATF’s ratings file',
                                    detail='The jurisdiction appears in the previous version but not in this one — check FATF’s website for the reason.',
                                    changes=[], index_before=weakness(o), index_after=None))
    order = {'high': 0, 'medium': 1, 'low': 2}
    notices.sort(key=lambda n: (order[n['importance']], n['country']))
    return notices


class Ratings:
    def __init__(self, db, on_change=None, *, timestamp=now):
        self.db = db
        self._timestamp = timestamp
        self.on_change = on_change          # e.g. FatfMonitor.recompute

    def latest(self, offset=0):
        r = self.db.one('SELECT * FROM fatf_ratings_versions ORDER BY id DESC LIMIT 1 OFFSET ?', (offset,))
        if not r:
            return None
        d = dict(r)
        d['data'] = json.loads(d['data'])
        d['notices'] = json.loads(d['notices'])
        return d

    def by_code(self):
        v = self.latest()
        if not v:
            return {}, None
        return {j['code']: j for j in v['data']['jurisdictions'] if j['code']}, v

    def import_bytes(self, data, filename, via='upload', actor='analyst'):
        filename = re.sub(r'[\\/]+', '_', filename or 'file.xlsx')[:200]
        sha = hashlib.sha256(data or b'').hexdigest()
        if self.db.one('SELECT 1 FROM fatf_ratings_versions WHERE sha256=?', (sha,)):
            return dict(status='unchanged', message='This exact file was already imported — nothing new.', version=self.view())
        parsed = parse(data, filename)
        prev = self.latest()
        if prev and parsed['updated'] and prev['data'].get('updated') and parsed['updated'] < prev['data']['updated']:
            raise RatingsError(f'This file is FATF’s version of {parsed["updated"]}, older than the one already recorded '
                               f'({prev["data"]["updated"]}). Nothing was imported.')
        notices = compare(prev['data'] if prev else None, parsed, parsed['labels'])
        if prev and parsed['updated'] == prev['data'].get('updated') and not [n for n in notices if n['kind'] != 'first']:
            pass                                     # same FATF version saved again (different bytes): recorded, no changes
        with self.db.tx() as c:
            vid = c.execute('INSERT INTO fatf_ratings_versions(imported_at,sha256,fatf_updated,filename,via,data,notices) VALUES(?,?,?,?,?,?,?)',
                            (self._timestamp(), sha, parsed['updated'], filename, via, json.dumps(parsed), json.dumps(notices))).lastrowid
            self.db.audit('fatf.ratings_import', None, dict(version=vid, fatf_updated=parsed['updated'], jurisdictions=len(parsed['jurisdictions']),
                                                            notices=len(notices), high=sum(1 for n in notices if n['importance'] == 'high'), via=via),
                          actor=actor, conn=c)
        if self.on_change:
            self.on_change(actor=actor, reason_hint='FATF ratings file imported')
        return dict(status='imported', version=self.view())

    def scan_folder(self, folder, actor='scheduler'):
        """Import any new FATF ratings file found in ``folder`` (newest first). Returns a list of results."""
        folder = Path(folder).expanduser()
        if not folder.is_dir():
            return []
        files = sorted((p for p in folder.iterdir() if p.is_file() and FILE_PATTERN.search(p.name) and p.stat().st_size <= MAX_BYTES),
                       key=lambda p: p.stat().st_mtime)
        seen = self.db.get_setting('fatf_ratings_seen', {}) or {}
        out = []
        for p in files:
            key = f'{p.name}|{int(p.stat().st_mtime)}|{p.stat().st_size}'
            if seen.get(p.name) == key:
                continue
            try:
                r = self.import_bytes(p.read_bytes(), p.name, via='watched folder', actor=actor)
                out.append(dict(file=p.name, status=r['status']))
            except RatingsError as e:
                out.append(dict(file=p.name, status='refused', message=str(e)))
            seen[p.name] = key
        if out:
            self.db.set_setting('fatf_ratings_seen', seen)
        return out

    def view(self, offset=0):
        v = self.latest(offset)
        if not v:
            return None
        rows = []
        for j in v['data']['jurisdictions']:
            s = summary(j)
            rows.append(dict(j, **{k: s[k] for k in ('low_effectiveness', 'non_compliant', 'key_weak', 'index')}))
        prev = self.latest(offset + 1)
        prev_index = {j['name']: weakness(j) for j in prev['data']['jurisdictions']} if prev else {}
        for r in rows:
            r['index_previous'] = prev_index.get(r['name'])
        return dict(id=v['id'], imported_at=v['imported_at'], fatf_updated=v['fatf_updated'], filename=v['filename'], via=v['via'],
                    jurisdictions=rows, notices=v['notices'], labels=v['data']['labels'], unrecognised=v['data']['unrecognised'],
                    previous=dict(id=prev['id'], fatf_updated=prev['fatf_updated'], imported_at=prev['imported_at']) if prev else None,
                    versions=self.db.one('SELECT COUNT(*) n FROM fatf_ratings_versions')['n'], method=INDEX_METHOD,
                    eff_label=EFF_LABEL, tc_label=TC_LABEL, key_recs=KEY_RECS, io_short=IO_SHORT)

    def history(self):
        return [dict(r) for r in self.db.query('SELECT id, imported_at, fatf_updated, filename, via FROM fatf_ratings_versions ORDER BY id DESC')]
