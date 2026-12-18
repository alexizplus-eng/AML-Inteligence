"""Bulk sanctions screening (CSV / Excel) and ongoing-monitoring rescreens.

Monitoring runs only while the application is open (on demand, or at start-up when enabled). There is no
background Windows service; the UI states this explicitly.
"""
import csv
import io
from datetime import date, datetime, timezone

from .identity.normalize import normalize_name
from .screening import sanctions

COLUMNS = {'name': ('name', 'full_name', 'full name', 'customer name', 'company name', 'legal name'),
           'type': ('type', 'subject_type', 'customer type', 'entity type'),
           'dob': ('dob', 'date of birth', 'birth date', 'incorporation date', 'incorporation_date'),
           'nationality': ('nationality', 'nationalities', 'citizenship', 'jurisdiction'),
           'residence': ('residence', 'country of residence', 'residence_country', 'country'),
           'aliases': ('aliases', 'alias', 'aka', 'trading names'),
           'registration': ('registration', 'registration number', 'registration_number', 'company number'),
           'lei': ('lei',), 'reference': ('reference', 'customer_ref', 'customer reference', 'id', 'customer id')}
MAX_ROWS = 2000


def read_rows(filename, data: bytes):
    name = (filename or '').lower()
    if name.endswith('.xlsx'):
        from openpyxl import load_workbook
        wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
        ws = wb.active
        it = ws.iter_rows(values_only=True)
        header = [str(h or '').strip().lower() for h in next(it, [])]
        raw = [dict(zip(header, ['' if v is None else str(v) for v in row])) for row in it]
    elif name.endswith('.csv') or name.endswith('.txt'):
        text = data.decode('utf-8-sig', errors='replace')
        dialect = csv.Sniffer().sniff(text[:4000], delimiters=',;\t') if text.strip() else csv.excel
        raw = [{(k or '').strip().lower(): (v or '') for k, v in r.items()} for r in csv.DictReader(io.StringIO(text), dialect=dialect)]
    else:
        raise ValueError('Upload a .csv or .xlsx file')
    if len(raw) > MAX_ROWS:
        raise ValueError(f'File has {len(raw)} rows; the limit is {MAX_ROWS}.')
    rows, errors, seen = [], [], {}
    for i, r in enumerate(raw, 2):
        def get(field):
            for alias in COLUMNS[field]:
                if r.get(alias, '').strip():
                    return r[alias].strip()
            return ''
        if not any(str(v).strip() for v in r.values()):
            continue
        rec = {f: get(f) for f in COLUMNS}
        if not rec['name'] or len(normalize_name(rec['name'])) < 2:
            errors.append(dict(row=i, error='Missing or invalid name'))
            continue
        t = rec['type'].lower()
        rec['type'] = 'corporate' if t.startswith(('corp', 'company', 'entity', 'org', 'legal')) else 'individual'
        # A reference, alias or any other supplied field can change the outcome.
        key = tuple(rec[field] for field in COLUMNS)
        rec['row'] = i
        rec['duplicate_of'] = seen.get(key)
        seen.setdefault(key, i)
        rows.append(rec)
    return rows, errors


def profile_from_row(r):
    p = dict(subject_type=r['type'], full_name=r['name'], aliases=r['aliases'], customer_ref=r['reference'])
    if r['type'] == 'corporate':
        p.update(incorporation_date=r['dob'], jurisdiction=r['nationality'], residence_country=r['residence'],
                 registration_number=r['registration'], lei=r['lei'])
    else:
        p.update(dob=r['dob'], nationalities=r['nationality'], residence_country=r['residence'])
    return {k: v for k, v in p.items() if v}


def run_bulk(data_dir, rows, threshold, job=None, offline=False):
    results, snapshots, seen = [], {}, {}
    for i, r in enumerate(rows):
        if job and job.cancel.is_set():
            results.append(dict(row=r['row'], name=r['name'], status='Cancelled — not screened'))
            continue
        job and job.update(f'Screening row {i + 1} of {len(rows)}', 100 * i / max(1, len(rows)))
        key = tuple(r[field] for field in COLUMNS)
        if key in seen:
            original = seen[key]
            results.append(dict(original, row=r['row'], status=f'Duplicate of row {original["row"]} - {original["status"]}'))
            continue
        res = sanctions.screen(data_dir, profile_from_row(r), threshold=threshold, offline=offline, snapshots=snapshots,
                               progress=(lambda k, state, p: job.source(k, state)) if job and not snapshots else None)
        results.append(dict(row=r['row'], name=r['name'], type=r['type'], reference=r['reference'],
                            status='Complete' if res['complete'] else 'Incomplete coverage',
                            sources={k: v['status'] for k, v in res['sources'].items()},
                            hits=[dict(source=h['source'], uid=h['uid'], name=h['name'], similarity=h['name_similarity'],
                                       preliminary=h['assessment']['preliminary']['label']) for h in res['results']],
                            summary=res['summary']))
        seen[key] = results[-1]
    return results


def export(results, fmt):
    header = ['Row', 'Name', 'Type', 'Reference', 'Status', 'Potential matches', 'Sources not completed', 'Match details']
    lines = []
    for r in results:
        hits = r.get('hits') or []
        incomplete = [k for k, v in (r.get('sources') or {}).items() if v != 'Completed']
        lines.append([r['row'], r['name'], r.get('type', ''), r.get('reference', ''), r['status'], len(hits), ', '.join(incomplete),
                      ' | '.join(f"{h['source']} {h['uid']} {h['name']} ({h['similarity']:.2f}; {h['preliminary']})" for h in hits)])
    if fmt == 'xlsx':
        from openpyxl import Workbook
        wb = Workbook()
        ws = wb.active
        ws.title = 'Bulk sanctions screening'
        ws.append(header)
        for l in lines:
            ws.append(l)
        ws.append([])
        ws.append(['Note', 'Name screening against cached official lists only. No result is a clearance. Incomplete sources are listed per row.'])
        buf = io.BytesIO()
        wb.save(buf)
        return buf.getvalue(), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(header)
    w.writerows(lines)
    return buf.getvalue().encode('utf-8-sig'), 'text/csv'


def monitoring_diff(history, current):
    """Compare each source with its last usable snapshot, even after a gap or a partial manual run."""
    active = {k for k, v in current['sources'].items() if sanctions.completed(v)}
    baselines, before = {}, set()
    for run in history:  # most recent first
        take = {k for k in active - baselines.keys()
                if sanctions.completed(run.get('sources', {}).get(k, {}), run.get('finished_at'))}
        baselines.update({k: run['id'] for k in take})
        before.update((h['source'], h['uid']) for h in run.get('results', []) if h['source'] in take)
        if len(baselines) == len(active):
            break
    after = {(h['source'], h['uid']) for h in current['results'] if h['source'] in active}
    ids = set(baselines.values())
    return dict(new=[dict(source=s, uid=u) for s, u in sorted(after - before)],
                removed=[dict(source=s, uid=u) for s, u in sorted(before - after)],
                not_comparable=sorted(set(current['sources']) - baselines.keys()),
                previous_run=next(iter(ids)) if len(ids) == 1 else None, baseline_runs=baselines)


def rescreen(services, case_ids=None, job=None, threshold=0.85, offline=False, scheduled=False):
    """Re-run sanctions screening for cases due for review (or given ids) and record differences."""
    today = date.today().isoformat()
    cases = [c for c in services.list_cases(include_demo=True)
             if (case_ids and c['id'] in case_ids) or (not case_ids and c['review_due'] and c['review_due'] <= today and c['status'] != 'Closed')]
    alerts, snapshots, processed, incomplete = [], {}, 0, 0
    for i, c in enumerate(cases):
        if job and job.cancel.is_set():
            break
        job and job.update(f'Rescreening {c["ref"]}', 100 * i / max(1, len(cases)))
        started = datetime.now(timezone.utc).isoformat(timespec='seconds')
        res = sanctions.screen(services.data_dir, c['profile'], threshold=threshold, offline=offline, snapshots=snapshots)
        diff = monitoring_diff(services.list_runs(c['id'], 'sanctions'), res)
        res['monitoring_diff'] = diff
        run_id = services.save_run(c['id'], 'sanctions', 'Complete' if res['complete'] else 'Incomplete', res, started)
        processed += 1
        incomplete += int(not res['complete'])
        if diff['new'] or diff['removed']:
            alerts.append(dict(case_id=c['id'], ref=c['ref'], run_id=run_id, **diff))
    log = services.db.get_setting('monitoring_log', []) or []
    log.insert(0, dict(at=datetime.now(timezone.utc).isoformat(timespec='seconds'), cases=processed, incomplete=incomplete, alerts=len(alerts),
                      mode='Scheduled (Task Scheduler)' if scheduled else 'Manual / start-up'))
    services.db.audit('monitoring.run', None, {'cases': processed, 'incomplete': incomplete, 'alerts': len(alerts), 'scheduled': scheduled})
    services.db.set_setting('monitoring_log', log[:50])
    return dict(cases=processed, incomplete=incomplete, alerts=alerts)
