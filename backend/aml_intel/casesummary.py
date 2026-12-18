"""Case summary (copyable text and PDF), the suggested outcome for each hit, and time from opening a case to its decisions.

The suggested outcome is the application's reading of the recorded evidence, for the analyst to review. It is never a
decision: the analyst decides, and the summary always shows both, labelled.
"""
import statistics
from datetime import datetime, timedelta, timezone

SUGGESTION = {
    'strong': ('Possible Match', 'A strong identifier (full date of birth or ID number) agrees. Confirm it against the KYC documents before deciding.'),
    'possible': ('Possible Match', 'The name agrees and some details support it, but nothing decisive. Obtain the missing details listed below.'),
    'conflicting': ('Verify conflicting details', 'A strong identifier contradicts the customer. Confirm the contradiction against the KYC documents before excluding.'),
    'insufficient': ('Obtain evidence', 'There is not enough on both sides to compare. Obtain the missing details listed below.'),
}
NOTE = 'Suggested by the application from the recorded evidence, for the analyst to review. Not a decision.'


def suggestion(assessment):
    """Suggested outcome plus what would settle the hit: decisive details and what is missing on each side."""
    a = assessment or {}
    key = (a.get('preliminary') or {}).get('key', 'insufficient')
    outcome, why = SUGGESTION.get(key, SUGGESTION['insufficient'])
    rows = [r for r in a.get('attributes', []) if r.get('key') not in ('name', 'subject_type', 'entity_type')]
    decisive = [dict(label=r['label'], strength=r['strength'], status=r['status'], status_key=r['status_key'],
                     customer=r.get('customer_value') or '', listed=r.get('candidate_values') or []) for r in rows]
    missing_customer = [r['label'] for r in rows if not r.get('customer_value') and r.get('candidate_values')]
    missing_listed = [r['label'] for r in rows if r.get('customer_value') and not r.get('candidate_values')]
    missing_both = [r['label'] for r in rows if not r.get('customer_value') and not r.get('candidate_values') and r['strength'] == 'strong']
    reasons = list((a.get('contradictory') or [])[:3]) + list((a.get('supporting') or [])[:3])
    return dict(outcome=outcome, why=why, key=key, note=NOTE, reasons=reasons, decisive=decisive,
                missing_customer=missing_customer, missing_listed=missing_listed, missing_both=missing_both)


def _ts(s):
    try:
        d = datetime.fromisoformat(str(s).replace('Z', '+00:00'))
        return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError):
        return None


# ------------------------------------------------------------------ summary
def build(svc, cid):
    c = svc.get_case(cid)
    p = c['profile']
    from .reports.evidence import assessment_lines
    from .services import DECISIONS
    hits = []
    for k in c['candidates']:
        a = k['assessment']
        sug = k['suggestion']
        d = k.get('decision')
        findings = [dict(title=f.get('title'), url=f.get('url'), source=f.get('source'), verification=f.get('verification'))
                    for f in c['findings'] if f.get('candidate_id') == k['id']][:10]
        hits.append(dict(narrative=assessment_lines(k),
            seq=k['seq'], name=k['name'], document=k.get('document_name') or 'Entered by the analyst', pages=k.get('pages') or [],
            provider=k.get('provider_classification'), provider_score=k.get('provider_score'),
            comparison=[dict(label=r['label'], customer=r.get('customer_value') or '—', listed='; '.join(r.get('candidate_values') or []) or '—',
                             status=r['status']) for r in a.get('attributes', [])],
            suggestion=sug, review=k['review'],
            decision=dict(outcome=d['decision'], label=DECISIONS.get(d['decision'], d['decision']), analyst=d['analyst'], at=d['created_at'],
                          rationale=d.get('rationale') or '', review_status=d.get('review_status'), follow_up=d.get('follow_up') or '',
                          factors=d.get('factors') or {})
            if d and d['decision'] != 'Pending Review' else None,
            prior_clearance=k.get('prior_clearance'),
            provider_check=[f"{x.get('label')} ({x.get('field')}): {x.get('finding')}" for x in ((a.get('provider_check') or {}).get('items') or [])
                            if x.get('verdict') in ('incorrect', 'overstated', 'incomplete', 'conflict')][:5],
            findings=findings))
    runs = [r for r in c['runs'] if r.get('kind') == 'sanctions']
    sanctions = None
    if runs:
        r = runs[0]
        sanctions = dict(at=r.get('finished_at') or r.get('started_at'), complete=bool(r.get('complete')), results=len(r.get('results') or []),
                         sources={k: (v.get('status') if isinstance(v, dict) else v) for k, v in (r.get('sources') or {}).items()})
    open_points = [f"Hit #{h['seq']} {h['name']}: no decision yet" for h in hits if not h['decision']]
    open_points.extend(f"Hit #{h['seq']} {h['name']}: {h['review']['label']} — {h['review']['next']}"
                       for h in hits if h['decision'] and not h['review']['complete'])
    if not hits and c['status'] != 'Closed':
        open_points.append('No records to compare. Verify extraction and document the review.')
    if any(not t['done'] for t in c['tasks']):
        open_points.append('There are unfinished follow-up tasks.')
    if not runs:
        open_points.append('Independent sanctions screening has not been run.')
    elif not sanctions['complete']:
        open_points.append('Independent sanctions screening is INCOMPLETE (a source failed or was not available).')
    return dict(case=dict(ref=c['ref'], status=c['status'], subject_type=c['subject_type'], opened=c['created_at'], opened_by=c['created_by'],
                          owner=c.get('assignee'), risk_level=c.get('risk_level'), is_demo=c['is_demo']),
                customer={k: v for k, v in p.items() if k != 'subject_type'},
                reports=[dict(file=d.get('filename'), provider=d.get('provider_hint') or 'General reader', pages=d.get('page_count')) for d in c['documents']],
                hits=hits, completions=c['completions'], sanctions=sanctions, open_points=open_points, time=case_time(svc, cid),
                generated=datetime.now(timezone.utc).isoformat(timespec='seconds'))


LABELS = {'full_name': 'Full name', 'dob': 'Date of birth', 'place_of_birth': 'Place of birth', 'nationalities': 'Nationality',
          'residence_country': 'Country of residence', 'gender': 'Gender', 'occupation': 'Occupation', 'employer': 'Employer', 'address': 'Address',
          'customer_ref': 'Customer reference', 'id_numbers': 'Identification', 'aliases': 'Aliases', 'registration_number': 'Registration number',
          'lei': 'LEI', 'incorporation_date': 'Incorporation date', 'jurisdiction': 'Jurisdiction', 'business_activity': 'Business activity'}


def _val(v):
    if isinstance(v, list):
        return '; '.join(f"{x.get('type', '')}: {x.get('number', '')}" if isinstance(x, dict) else str(x) for x in v)
    return str(v)


def to_text(s):
    """Plain text for pasting into another system."""
    c = s['case']
    out = [f"CASE SUMMARY — {c['ref']}" + (' (FICTIONAL DEMO)' if c['is_demo'] else ''),
           f"Status: {c['status']} · Opened {c['opened'][:10]} by {c['opened_by']}" + (f" · Owner: {c['owner']}" if c['owner'] else '')
           + (f" · Risk level: {c['risk_level']}" if c['risk_level'] else ''), '',
           'CUSTOMER']
    out += [f"  {LABELS.get(k, k)}: {_val(v)}" for k, v in s['customer'].items() if v and k in LABELS]
    if s['reports']:
        out += ['', 'SCREENING REPORTS'] + [f"  {r['file']} ({r['provider']}, {r['pages'] or '?'} page(s))" for r in s['reports']]
    for note in s.get('completions', []):
        out += ['', f"Completion by {note['by']} on {note['at']}", note['note']]
    for h in s['hits']:
        out += ['', f"HIT #{h['seq']}: {h['name']}", f"  Source: {h['document']}" + (f", page(s) {', '.join(map(str, h['pages']))}" if h['pages'] else '')
                + (f" · Provider result: {h['provider']}" if h['provider'] else '')]
        out.extend('  '+line for line in h.get('narrative',[]))
        out.append('  Details compared (customer | listed | result):')
        out += [f"    {r['label']}: {r['customer']} | {r['listed']} | {r['status']}" for r in h['comparison']]
        sg = h['suggestion']
        out.append(f"  Suggested outcome (application, for review): {sg['outcome']} — {sg['why']}")
        if sg['missing_customer'] or sg['missing_listed']:
            out.append('  Missing to settle it: ' + '; '.join(
                [f"customer {x.lower()}" for x in sg['missing_customer']] + [f"listed person's {x.lower()}" for x in sg['missing_listed']]))
        if h['prior_clearance']:
            pc = h['prior_clearance']
            out.append(f"  Cleared before: {pc['cleared_at'][:10]} by {pc['cleared_by']} in {pc['case_ref']} (listed record {pc['status']}).")
        for x in h['provider_check']:
            out.append(f"  Provider result check: {x}")
        for f in h['findings']:
            out.append(f"  Source: {f['title']} — {f['url'] or 'no link'} ({f['verification']})")
        if h['decision']:
            d = h['decision']
            out.append(f"  ANALYST DECISION: {d['label']} — {d['analyst']}, {d['at'][:16].replace('T', ' ')}"
                       + (f" (review: {d['review_status']})" if d['review_status'] and d['review_status'] != 'Not required' else ''))
            if d['factors']:
                out.append('  Analyst checks: ' + '; '.join(f"{'photograph' if k == 'photo' else 'context'} — {v}" for k, v in d['factors'].items()))
            out.append(f"  Reasoning: {d['rationale']}")
            if d['follow_up']:
                out.append(f"  Follow-up: {d['follow_up']}")
        else:
            out.append('  ANALYST DECISION: not yet made')
    if s['sanctions']:
        sc = s['sanctions']
        out += ['', 'INDEPENDENT SANCTIONS SCREENING', f"  {sc['at'][:16].replace('T', ' ') if sc['at'] else ''} — {'complete' if sc['complete'] else 'INCOMPLETE'}"
                f", {sc['results']} potential name match(es)"] + [f"  {k}: {v}" for k, v in sc['sources'].items()]
    if s['open_points']:
        out += ['', 'OPEN POINTS'] + [f"  - {x}" for x in s['open_points']]
    t = s['time']
    if t.get('minutes') is not None:
        out += ['', f"Time from opening the case to the last decision: {t['minutes']} minute(s)."]
    out += ['', 'Suggested outcomes are the application’s reading of the evidence. Final decisions are made by the authorised analyst.',
            f"Generated {s['generated'][:16].replace('T', ' ')} UTC by AML Intelligence."]
    return '\n'.join(out)


def to_pdf(s):
    import io
    from xml.sax.saxutils import escape
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
    st = getSampleStyleSheet()
    small = st['BodyText'].clone('small', fontSize=8.5, leading=11)
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, leftMargin=16 * mm, rightMargin=16 * mm, topMargin=16 * mm, bottomMargin=16 * mm,
                            title=f"Case summary {s['case']['ref']}")
    P = lambda t, sty=small: Paragraph(escape(str(t)), sty)  # noqa: E731
    c = s['case']
    el = [Paragraph(escape(f"Case summary — {c['ref']}" + (' (fictional demo)' if c['is_demo'] else '')), st['Title']),
          P(f"Status: {c['status']} · opened {c['opened'][:10]} by {c['opened_by']}" + (f" · owner {c['owner']}" if c['owner'] else '')
            + (f" · risk level {c['risk_level']}" if c['risk_level'] else '')), Spacer(1, 6),
          Paragraph('Customer', st['Heading2'])]
    rows = [[P(LABELS.get(k, k)), P(_val(v))] for k, v in s['customer'].items() if v and k in LABELS]
    if rows:
        t = Table(rows, colWidths=[45 * mm, 130 * mm]); t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.3, colors.lightgrey), ('VALIGN', (0, 0), (-1, -1), 'TOP')]))
        el.append(t)
    for note in s.get('completions', []):
        out += ['', f"Completion by {note['by']} on {note['at']}", note['note']]
    for h in s['hits']:
        el += [Spacer(1, 8), Paragraph(escape(f"Hit #{h['seq']}: {h['name']}"), st['Heading2']),
               P(f"Source: {h['document']}" + (f", page(s) {', '.join(map(str, h['pages']))}" if h['pages'] else '') + (f" · provider result: {h['provider']}" if h['provider'] else ''))]
        el.extend(P(line) for line in h.get('narrative',[]))
        data = [[P('Detail'), P('Customer'), P('Listed person'), P('Result')]] + [[P(r['label']), P(r['customer']), P(r['listed']), P(r['status'])] for r in h['comparison']]
        t = Table(data, colWidths=[38 * mm, 50 * mm, 50 * mm, 37 * mm], repeatRows=1)
        t.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.3, colors.lightgrey), ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#eef1f5')), ('VALIGN', (0, 0), (-1, -1), 'TOP')]))
        el += [Spacer(1, 3), t, Spacer(1, 3)]
        sg = h['suggestion']
        el.append(P(f"Suggested outcome (application, for review): {sg['outcome']} — {sg['why']}"))
        if sg['missing_customer'] or sg['missing_listed']:
            el.append(P('Missing to settle it: ' + '; '.join([f"customer {x.lower()}" for x in sg['missing_customer']] + [f"listed person's {x.lower()}" for x in sg['missing_listed']])))
        for x in h['provider_check']:
            el.append(P(f'Provider result check: {x}'))
        for f in h['findings']:
            el.append(P(f"Source: {f['title']} — {f['url'] or 'no link'} ({f['verification']})"))
        d = h['decision']
        el.append(Paragraph('<b>Analyst decision:</b> ' + (escape(f"{d['label']} — {d['analyst']}, {d['at'][:16].replace('T', ' ')}") if d else 'not yet made'), small))
        if d:
            if d['factors']:
                el.append(P('Analyst checks: ' + '; '.join(f"{'photograph' if k == 'photo' else 'context'} — {v}" for k, v in d['factors'].items())))
            el.append(P('Reasoning: ' + d['rationale']))
    if s['open_points']:
        el += [Spacer(1, 8), Paragraph('Open points', st['Heading2'])] + [P('• ' + x) for x in s['open_points']]
    el += [Spacer(1, 12), Paragraph('Sign-off', st['Heading2'])]
    sign = Table([[P('Analyst'), P('Name / signature'), P('Date')], [P(''), P(''), P('')], [P('Reviewer'), P('Name / signature'), P('Date')], [P(''), P(''), P('')]],
                 colWidths=[35 * mm, 95 * mm, 45 * mm], rowHeights=[None, 12 * mm, None, 12 * mm])
    sign.setStyle(TableStyle([('GRID', (0, 0), (-1, -1), 0.3, colors.grey), ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#eef1f5')),
                              ('BACKGROUND', (0, 2), (-1, 2), colors.HexColor('#eef1f5'))]))
    el.append(sign)
    el += [Spacer(1, 10), P('Suggested outcomes are the application’s reading of the evidence. Final decisions are made by the authorised analyst. '
                            f"Generated {s['generated'][:16].replace('T', ' ')} UTC by AML Intelligence.")]
    doc.build(el)
    return buf.getvalue()


# ------------------------------------------------------------------ time from opening to decision
def _decision_times(svc, cid=None):
    """Elapsed times to the latest non-pending decision on every active hit."""
    rows = svc.db.query("""SELECT c.created_at, MAX(d.created_at) AS done
        FROM cases c JOIN candidates k ON k.case_id=c.id AND k.state='active'
        LEFT JOIN decisions d ON d.id=(SELECT MAX(id) FROM decisions WHERE candidate_id=k.id)
        WHERE ((? IS NULL AND c.is_demo=0) OR c.id=?)
        GROUP BY c.id HAVING COUNT(*)=SUM(CASE WHEN d.decision!='Pending Review'
            AND d.review_status!='Returned to analyst' THEN 1 ELSE 0 END)""", (cid, cid))
    for row in rows:
        start, done = _ts(row['created_at']), _ts(row['done'])
        if start and done and done >= start:
            yield done, (done - start).total_seconds() / 60


def case_time(svc, cid):
    for done, minutes in _decision_times(svc, cid):
        return dict(minutes=round(minutes), decided_at=done.isoformat(timespec='seconds'))
    return dict(minutes=None)


def time_metrics(svc, weeks=8, baseline=None):
    """Compare measured average clock time with a team-provided average on the same basis."""
    rows = list(_decision_times(svc))
    today = datetime.now(timezone.utc).date()
    start = today - timedelta(days=today.weekday())        # this week's Monday
    out = []
    for w in range(weeks - 1, -1, -1):
        ws = start - timedelta(weeks=w)
        xs = [m for d, m in rows if d and ws <= d.date() < ws + timedelta(days=7)]
        out.append(dict(week=ws.isoformat(), cases=len(xs), median=round(statistics.median(xs)) if xs else None,
                        average=round(statistics.mean(xs)) if xs else None))
    recent = [m for d, m in rows if today - timedelta(days=29) <= d.date() <= today]
    avg = statistics.mean(recent) if recent else None
    diff = baseline - avg if avg is not None and isinstance(baseline, (int, float)) and baseline > 0 else None
    note = 'Elapsed time includes waiting. Demo cases are excluded.'
    if diff is not None:
        direction = 'faster' if diff > 0 else 'slower'
        comparison = f'{abs(diff):.1f} min ({abs(diff) * 100 / baseline:.1f}%) {direction} per case' if abs(diff) >= .05 else 'no measurable difference'
        note = f'30-day average {avg:.1f} min, {comparison} compared with your baseline. ' + note
    return dict(weeks=out, last_30_days=dict(cases=len(recent), median=round(statistics.median(recent)) if recent else None,
                                            average=round(avg, 1) if avg is not None else None,
                                            minutes_saved_per_case=round(diff, 1) if diff is not None else None,
                                            total_minutes_saved=round(diff * len(recent), 1) if diff is not None else None),
                baseline_minutes=baseline, note=note)
