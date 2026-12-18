"""Investigation reports: PDF, Word, Excel, HTML and JSON from one structured model.

Each report records an audit reference (report ID + SHA-256 of the canonical JSON) in the audit log.
"""
import hashlib
import html
import io
import json
import uuid
from datetime import datetime, timezone

from .. import config
from .evidence import assessment_lines, case_checks, assisted_reviews, assisted_lines
from ..storage.db import analyst

RED, INK, MUTED = '#006D68', '#172333', '#526174'
LIMITATIONS = [
    'Preliminary assessments are deterministic rule outputs, not identity decisions or probabilities.',
    "Provider match scores are the screening provider's similarity measures, not probabilities of identity.",
    'Public-source research is limited to the sources listed under coverage; zero results are not clearance.',
    'Search results are leads until an analyst verifies the original source.',
    'PDF extraction must be checked against the original pages; unsupported layouts may be incomplete.',
]


def build(services, cid, candidate_ids=None, detailed=True, scope='all'):
    case = services.get_case(cid)
    p = case['profile']
    cands = [k for k in case['candidates'] if not candidate_ids or k['id'] in candidate_ids]
    if candidate_ids and set(candidate_ids)!={k['id'] for k in cands}:
        from ..services import Invalid
        raise Invalid('A selected record changed. Reload the case before exporting.')
    if scope != 'all':
        from ..services import Invalid
        if scope not in ('positive', 'shortlist', 'significant') or candidate_ids:
            raise Invalid('Choose one report scope.')
        if scope=='significant':
            cands=[k for k in cands if k['resolution']['code'] in ('positive','potential')]
        else:
            cands = [k for k in cands if k['review']['group']=='matches' and (scope=='shortlist' or k['review']['complete'])]
        if not cands:
            raise Invalid('No records match this scope. Review the current case before exporting.')
        cands.sort(key=lambda k:k['triage']['rank'])
    findings = case['findings']
    sanctions = next((r for r in case['runs'] if r['kind'] == 'sanctions'), None)
    research = [r for r in case['runs'] if r['kind'] == 'research']
    unresolved = []
    waiting = sum(not k['review']['complete'] for k in case['candidates'])
    if waiting:
        unresolved.append(f'{waiting} records still require review or approval across the full case.')
    if not case['candidates'] and case['status'] != 'Closed':
        unresolved.append('No records extracted. Check the original and document the outcome.')
    if any(not t['done'] for t in case['tasks']):
        unresolved.append('Follow-up tasks remain open.')
    if not sanctions:
        unresolved.append('Independent sanctions screening has not been run.')
    if len(cands) != len(case['candidates']):
        unresolved.append(f'Limited export. Contains {len(cands)} of {len(case["candidates"])} records.')

    for d in case['documents']:
        unresolved += [f"{d['filename']}: {w}" for w in d.get('warnings', [])]
    if sanctions and not sanctions.get('complete', True):
        unresolved.append('Sanctions screening incomplete: ' + sanctions.get('summary', ''))
    for r in research[:1]:
        for e in r.get('errors', [])[:20]:
            unresolved.append(f"Research source {e.get('source')}: {e.get('error')}")
    report_id = 'RPT-' + uuid.uuid4().hex[:10].upper()
    model = dict(
        report_id=report_id, generated_at=datetime.now(timezone.utc).isoformat(timespec='seconds'), generated_by=analyst(),
        application=f'{config.APP_NAME} {config.VERSION}', organisation=config.ORGANISATION, detailed=detailed,
        demo=case['is_demo'], review_scope=scope if not candidate_ids else 'selection',
        case=dict(ref=case['ref'], status=case['status'], review_due=case['review_due'], created_at=case['created_at'], subject_type=case['subject_type']),
        customer={k: v for k, v in p.items() if k not in ('additional_info',)},
        scope=dict(documents=[dict(filename=d['filename'], sha256=d['sha256'], pages=d['page_count'], provider=d.get('provider_hint') or 'Not identified',
                                   declared=d.get('declared_counts'), extracted=d.get('extracted_count')) for d in case['documents']],
                   sanctions=dict(summary=sanctions.get('summary'), sources={k: v.get('status') for k, v in sanctions.get('sources', {}).items()},
                                  date=sanctions.get('finished_at')) if sanctions else None,
                   research=[dict(date=r.get('finished_at'), candidate=r.get('candidate_name'), statuses={k: v.get('status') for k, v in r.get('statuses', {}).items()}) for r in research[:5]]),
        candidates=[], limitations=LIMITATIONS + [f"Case completion by {n['by']} on {n['at']} — {n['note']}" for n in case['completions']], unresolved=unresolved,
        signature=config.SIGNATURE,
    )
    model['checks']=case_checks(case)
    assisted=assisted_reviews(services,cid,cands)
    for k in cands:
        narrative=assessment_lines(k)
        ai=assisted.get(k['id'])
        if ai and isinstance(ai['result'],dict):
            narrative.extend(assisted_lines(ai))
        a = k['assessment']
        dec = k.get('decision')
        kf = [f for f in findings if f.get('candidate_id') == k['id']]
        model['candidates'].append(dict(
            seq=k['seq'], name=k['name'], document=k.get('document_name'), pages=k.get('pages'), origin=k.get('origin'),
            provider_classification=k.get('provider_classification'), provider_score=k.get('provider_score'),
            preliminary=dict(a['preliminary'], rationale=' '.join(filter(None,[
                k['triage']['detail'] if k['triage']['code'] in ('full','mixed') else a['preliminary']['rationale'],
                'Verify the boundary of this record on the original page.' if k['triage']['check_boundary'] else '',
                *['Birth date source · ' + v['evidence'] for v in k['attributes'].get('dob',[]) if v.get('source')=='analyst-verified']
            ]))), method=a['method'], review_basis=k['triage']['title'],
            comparison=[dict(attribute=r['label'], customer=r['customer_value'], candidate='; '.join(r['candidate_values']), status=r['status'],
                             explanation=r['explanation'], pages=sorted({e['page'] for e in r['evidence'] if e.get('page')})) for r in a['attributes']],
            context=[dict(label=c['label'], values=c['values'], note=c['explanation']) for c in a['context']],
            supporting=a['supporting'], contradictory=a['contradictory'], missing=a['missing'], ambiguous=a['ambiguous'],
            verification_steps=a['verification_steps'],
            provider_check=dict(headline=a['provider_check']['headline'], items=[dict(field=i['field'], provider=i['provider'], shows=i['provider_says'], check=i['label'],
                                                                                    finding=i['finding'], page=i.get('page')) for i in a['provider_check']['items']])
            if a.get('provider_check') else None,
            review=k['review'],resolution=k['resolution'],narrative=narrative,assisted_review=ai,
            decision=dict(decision=dec['label'] + (' · ' + dec['review_status'] if dec['review_status'] != 'Not required' else ''),
                          review_status=dec['review_status'], follow_up=dec.get('follow_up'), rationale=dec.get('rationale'), analyst=dec['analyst'], at=dec['created_at'],
                          references=dec.get('references'), amendments=len(k['decision_history']) - 1) if dec else None,
            decision_history=[dict(decision=h['label'], analyst=h['analyst'], at=h['created_at']) for h in k['decision_history']] if detailed else [],
            findings=[dict(title=f.get('title'), publisher=f.get('publisher'), url=f.get('url'), published=f.get('published_at'),
                           retrieved=f.get('retrieved_at'), verification=f['verification'], simulated=f['is_simulated'],
                           topic=f.get('topic'), legal_stage=f.get('legal_stage'), comment=f.get('analyst_comment'), query=f.get('query'))
                      for f in kf],
            warnings=k.get('warnings', [])))
    canonical = json.dumps(model, sort_keys=True, default=str).encode()
    model['content_sha256'] = hashlib.sha256(canonical).hexdigest()
    logo = services.data_dir / 'logo.png'
    model['_logo'] = logo.read_bytes() if logo.exists() else None
    services.db.audit('report.generated', cid, {'report_id': report_id, 'sha256': model['content_sha256'], 'detailed': detailed,
                                                'candidates': [k['id'] for k in cands]})
    return model


FIELD_LABELS = dict(full_name='Full legal name', aliases='Aliases', maiden_name='Maiden name', dob='Date of birth', place_of_birth='Place of birth',
                    nationalities='Nationality / citizenship', residence_country='Country of residence', gender='Gender', occupation='Occupation',
                    employer='Employer', address='Address', customer_ref='Internal customer reference', registration_number='Registration number',
                    lei='LEI', incorporation_date='Incorporation date', jurisdiction='Jurisdiction', trading_names='Trading names',
                    business_activity='Business activity', directors='Directors', shareholders='Shareholders', ubos='Ultimate beneficial owners',
                    subject_type='Subject type', first_name='First name', middle_name='Middle name', last_name='Last name', id_numbers='Identification numbers')


def _rationale(decision):
    text = decision.get('rationale') or ''
    refs = decision.get('references') or []
    if refs:
        text += ' · Evidence — ' + ', '.join(map(str, refs))
    if decision.get('follow_up'):
        text += ' · Next step — ' + str(decision['follow_up'])
    return text


def _fmt(v):
    if isinstance(v, list):
        return '; '.join(f"{x.get('type')}: {x.get('number')}" if isinstance(x, dict) else str(x) for x in v)
    return str(v)


def to_json(model):
    model = {k: v for k, v in model.items() if not k.startswith('_')}
    return json.dumps(model, indent=2, ensure_ascii=False, default=str).encode('utf-8')


def to_html(model):
    e = lambda x: html.escape(str(x if x is not None else ''))

    def link(u):
        return f'<a href="{e(u)}" target="_blank" rel="noopener noreferrer">{e(u)}</a>' if u and str(u).startswith(('http://', 'https://')) else e(u)
    status_color = {'Exact agreement': '#1f7a4d', 'Partial agreement': '#3d7a1f', 'Possible variation': '#9a6b00', 'Contradictory information': '#b3261e',
                    'Missing information': '#6b7280', 'Not comparable': '#6b7280', 'Requires verification': '#a15c00'}
    import base64
    logo_html = f'<img src="data:image/png;base64,{base64.b64encode(model["_logo"]).decode()}" alt="XM" style="height:34px;margin-bottom:6px">' if model.get('_logo') else ''
    out = [f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{e(model['case']['ref'])} — Investigation report</title>
<style>body{{font:14px/1.5 "Segoe UI",system-ui,sans-serif;color:{INK};max-width:1050px;margin:32px auto;padding:0 24px}}
h1{{font-size:24px;margin:0}}h2{{font-size:17px;border-bottom:2px solid {RED};padding-bottom:4px;margin-top:32px}}h3{{font-size:15px;margin:22px 0 6px}}
table{{border-collapse:collapse;width:100%;margin:8px 0}}td,th{{border:1px solid #dde4ec;padding:6px 8px;text-align:left;vertical-align:top}}th{{background:#f3f5f8}}
.muted{{color:{MUTED}}}.band{{border-left:4px solid {RED};padding:10px 14px;background:#fff6f6;margin:14px 0}}.pill{{display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;color:#fff}}
.head{{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid {INK};padding-bottom:10px}}footer{{margin-top:40px;font-size:12px;color:{MUTED};border-top:1px solid #dde4ec;padding-top:8px}}
@media print{{a{{color:{INK}}}}}</style></head><body>
<div class="head"><div>{logo_html}<div class="muted">{e(model['organisation'])} · {e(model['application'])}</div><h1>AML Investigation Report — {e(model['case']['ref'])}</h1></div>
<div class="muted" style="text-align:right">Report {e(model['report_id'])}<br>{e(model['generated_at'])} · {e(model['generated_by'])}</div></div>''']
    if model['demo']:
        out.append('<div class="band"><b>DEMONSTRATION — FICTIONAL DATA.</b> Simulated results are labelled as such.</div>')
    out.append('<div class="band">This report supports, and does not replace, the judgement of an authorised analyst. Preliminary assessments are not identity decisions.</div>')
    out.append('<h2>1. Customer profile</h2><table>' + ''.join(f'<tr><th style="width:30%">{e(FIELD_LABELS.get(k, k))}</th><td>{e(_fmt(v))}</td></tr>' for k, v in model['customer'].items()) + '</table>')
    c = model['case']
    out.append(f"<p class='muted'>Case status: {e(c['status'])} · Review due: {e(c['review_due'] or 'not set')} · Opened: {e(c['created_at'])}</p>")
    out.append('<h2>2. Investigation scope</h2><table><tr><th>Screening report</th><th>Provider (detected)</th><th>Pages</th><th>Declared / extracted candidates</th><th>SHA-256</th></tr>')
    for d in model['scope']['documents']:
        out.append(f"<tr><td>{e(d['filename'])}</td><td>{e(d['provider'])}</td><td>{e(d['pages'])}</td><td>{e(max(d['declared']) if d['declared'] else 'not stated')} / {e(d['extracted'])}</td><td style='font-family:monospace;font-size:11px'>{e(d['sha256'][:24])}…</td></tr>")
    out.append('</table>')
    if model['scope']['sanctions']:
        s = model['scope']['sanctions']
        out.append(f"<p><b>Independent sanctions screening</b> ({e(s['date'])}): {e(s['summary'])}<br>" + ', '.join(f'{e(k)}: {e(v)}' for k, v in s['sources'].items()) + '</p>')
    out.extend(f'<p>{e(line)}</p>' for line in model['checks'])
    out.append('<h2>3. Candidates</h2>')
    for k in model['candidates']:
        pre = k['preliminary']
        out.append(f"<h3>Candidate #{e(k['seq'])} — {e(k['name'])}</h3><p class='muted'>{e(k['document'] or 'Manual entry')} · pages {e(', '.join(map(str, k['pages'] or [])) or 'n/a')} · "
                   f"Provider classification: <b>{e(k['provider_classification'])}</b>{' · provider score ' + e(k['provider_score']) + ' (not a probability)' if k['provider_score'] else ''}</p>")
        out.extend(f"<p>{e(line)}</p>" for line in k["narrative"])
        out.append(f"<p>Application preliminary assessment: <b>{e(pre['label'])}</b> — {e(pre['rationale'])} <span class='muted'>({e(k['method'])})</span></p>")
        out.append('<table><tr><th>Attribute</th><th>Customer</th><th>Candidate</th><th>Status</th><th>Explanation</th><th>Page</th></tr>')
        for r in k['comparison']:
            col = status_color.get(r['status'], MUTED)
            out.append(f"<tr><td>{e(r['attribute'])}</td><td>{e(r['customer'] or '—')}</td><td>{e(r['candidate'] or '—')}</td><td><span class='pill' style='background:{col}'>{e(r['status'])}</span></td><td>{e(r['explanation'])}</td><td>{e(', '.join(map(str, r['pages'])))}</td></tr>")
        out.append('</table>')
        pc = k.get('provider_check')
        if pc and pc['items']:
            out.append(f"<p><b>Provider result check:</b> {e(pc['headline'])}.</p><table><tr><th>Field</th><th>Provider shows</th><th>Check</th><th>Why</th><th>Page</th></tr>")
            for i in pc['items']:
                out.append(f"<tr><td>{e(i['field'])}</td><td>{e(i['shows'])}</td><td><b>{e(i['check'])}</b></td><td>{e(i['finding'])}</td><td>{e(i['page'] or '')}</td></tr>")
            out.append('</table>')
        for c2 in k['context']:
            out.append(f"<p class='muted'><b>{e(c2['label'])}:</b> {e('; '.join(c2['values']))} — {e(c2['note'])}</p>")
        if model['detailed']:
            for title, items in (('Supporting evidence', k['supporting']), ('Contradictory evidence', k['contradictory']), ('Missing information', k['missing']),
                                 ('Ambiguous evidence', k['ambiguous']), ('Recommended verification steps', k['verification_steps'])):
                if items:
                    out.append(f'<p><b>{title}</b></p><ul>' + ''.join(f'<li>{e(x)}</li>' for x in items) + '</ul>')
        if k['findings']:
            out.append('<p><b>External sources</b></p><table><tr><th>Title</th><th>Publisher</th><th>Published</th><th>Retrieved</th><th>Status</th><th>URL</th></tr>')
            for f in k['findings']:
                out.append(f"<tr><td>{'<b>[SIMULATED]</b> ' if f['simulated'] else ''}{e(f['title'])}{'<br><span class=muted>' + e(f['comment']) + '</span>' if f['comment'] else ''}</td><td>{e(f['publisher'])}</td><td>{e(f['published'])}</td><td>{e(f['retrieved'])}</td><td>{e(f['verification'])}{' · ' + e(f['legal_stage']) if f['legal_stage'] else ''}</td><td>{link(f['url'])}</td></tr>")
            out.append('</table>')
        d = k['decision']
        if d:
            out.append(f"<div class='band'><b>Analyst decision:</b> {e(d['decision'])} — {e(d['analyst'])}, {e(d['at'])}{' · amended ' + str(d['amendments']) + ' time(s)' if d['amendments'] else ''}<br><b>Rationale:</b> {e(_rationale(d))}</div>")
        else:
            out.append("<div class='band'><b>Analyst decision:</b> not yet recorded.</div>")
        if model['detailed'] and k['decision_history'] and len(k['decision_history']) > 1:
            out.append('<p class="muted">Decision history: ' + ' → '.join(f"{e(h['decision'])} ({e(h['analyst'])}, {e(h['at'])})" for h in k['decision_history']) + '</p>')
        if k['warnings']:
            out.append('<p class="muted">Extraction notes: ' + e(' '.join(k['warnings'])) + '</p>')
    out.append('<h2>4. Coverage limitations</h2><ul>' + ''.join(f'<li>{e(x)}</li>' for x in model['limitations']) + '</ul>')
    out.append('<h2>5. Unresolved errors and warnings</h2>' + ('<ul>' + ''.join(f'<li>{e(x)}</li>' for x in model['unresolved']) + '</ul>' if model['unresolved'] else '<p>None recorded.</p>'))
    out.append(f"<footer>Audit reference {e(model['report_id'])} · content SHA-256 {e(model['content_sha256'])}<br>{e(model['signature'])}</footer></body></html>")
    return '\n'.join(out).encode('utf-8')


def to_pdf(model):
    from reportlab.lib import colors
    from reportlab.lib.enums import TA_LEFT
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
    e = lambda x: html.escape(str(x if x is not None else ''))
    ss = getSampleStyleSheet()
    body = ParagraphStyle('b', parent=ss['BodyText'], fontSize=9, leading=12, alignment=TA_LEFT)
    small = ParagraphStyle('s', parent=body, fontSize=8, leading=10, textColor=colors.HexColor(MUTED))
    h1 = ParagraphStyle('h1', parent=ss['Heading1'], fontSize=16, textColor=colors.HexColor(INK))
    h2 = ParagraphStyle('h2', parent=ss['Heading2'], fontSize=12, textColor=colors.HexColor(RED), spaceBefore=10)
    h3 = ParagraphStyle('h3', parent=ss['Heading3'], fontSize=10.5, textColor=colors.HexColor(INK))
    P = lambda t, s=body: Paragraph(t, s)
    story = []
    if model.get('_logo'):
        from reportlab.lib.utils import ImageReader
        from reportlab.platypus import Image as RLImage
        ir = ImageReader(io.BytesIO(model['_logo']))
        iw, ih = ir.getSize()
        story.append(RLImage(io.BytesIO(model['_logo']), width=12 * mm * iw / ih, height=12 * mm, hAlign='LEFT'))
    story += [P(f"{e(model['organisation'])} · {e(model['application'])}", small), P(f"AML Investigation Report — {e(model['case']['ref'])}", h1),
             P(f"Report {e(model['report_id'])} · generated {e(model['generated_at'])} by {e(model['generated_by'])}", small), Spacer(1, 4)]
    if model['demo']:
        story.append(P('<b>DEMONSTRATION — FICTIONAL DATA.</b> Simulated results are labelled as such.', body))
    story.append(P('This report supports, and does not replace, the judgement of an authorised analyst. Preliminary assessments are not identity decisions.', small))
    ts = TableStyle([('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#DDE4EC')), ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#F3F5F8')),
                     ('VALIGN', (0, 0), (-1, -1), 'TOP'), ('FONTSIZE', (0, 0), (-1, -1), 8)])
    story += [P('1. Customer profile', h2), Table([[P('<b>Field</b>'), P('<b>Value</b>')]] + [[P(e(FIELD_LABELS.get(k, k))), P(e(_fmt(v)))] for k, v in model['customer'].items()],
                                                  colWidths=[50 * mm, 120 * mm], style=ts)]
    story += [P('2. Investigation scope', h2)]
    for d in model['scope']['documents']:
        story.append(P(f"{e(d['filename'])} — provider: {e(d['provider'])}; {e(d['pages'])} pages; declared {e(max(d['declared']) if d['declared'] else 'not stated')} / extracted {e(d['extracted'])}; SHA-256 {e(d['sha256'][:16])}…", body))
    if model['scope']['sanctions']:
        story.append(P(f"Independent sanctions screening: {e(model['scope']['sanctions']['summary'])}", body))
    story.extend(P(e(line),body) for line in model['checks'])
    story.append(P('3. Candidates', h2))
    for k in model['candidates']:
        story.append(P(f"Candidate #{e(k['seq'])} — {e(k['name'])}", h3))
        story.append(P(f"Pages {e(', '.join(map(str, k['pages'] or [])))} · provider classification <b>{e(k['provider_classification'])}</b>"
                       + (f" · provider score {e(k['provider_score'])} (not a probability)" if k['provider_score'] else '') + '', small))
        story.extend(P(e(line),body) for line in k['narrative'])
        story.append(P(f"Preliminary assessment: <b>{e(k['preliminary']['label'])}</b> — {e(k['preliminary']['rationale'])}", body))
        rows = [[P('<b>Attribute</b>'), P('<b>Customer</b>'), P('<b>Candidate</b>'), P('<b>Status</b>'), P('<b>Pg</b>')]]
        rows += [[P(e(r['attribute'])), P(e(r['customer'] or '—')), P(e(r['candidate'] or '—')), P(e(r['status'])), P(e(','.join(map(str, r['pages']))))] for r in k['comparison']]
        story.append(Table(rows, colWidths=[35 * mm, 40 * mm, 45 * mm, 38 * mm, 12 * mm], style=ts, repeatRows=1))
        pc = k.get('provider_check')
        if pc and pc['items']:
            story.append(P(f"<b>Provider result check:</b> {e(pc['headline'])}.", body))
            prow = [[P('<b>Field</b>'), P('<b>Provider shows</b>'), P('<b>Check</b>'), P('<b>Why</b>')]]
            prow += [[P(e(i['field']), small), P(e(i['shows']), small), P(e(i['check']), small), P(e(i['finding']), small)] for i in pc['items']]
            story.append(Table(prow, colWidths=[25 * mm, 45 * mm, 30 * mm, 70 * mm], style=ts, repeatRows=1))
        if model['detailed'] and k['verification_steps']:
            story.append(P('<b>Recommended verification steps</b>', body))
            for s in k['verification_steps']:
                story.append(P('• ' + e(s), body))
        for f in k['findings']:
            story.append(P(f"{'[SIMULATED] ' if f['simulated'] else ''}{e(f['title'])} — {e(f['publisher'])}, {e(f['published'])} · {e(f['verification'])} · "
                           f"<link href='{e(f['url'])}' color='blue'>{e(f['url'])}</link>", small))
        d = k['decision']
        story.append(P(f"<b>Analyst decision:</b> {e(d['decision'])} — {e(d['analyst'])}, {e(d['at'])}. <b>Rationale:</b> {e(_rationale(d))}" if d else '<b>Analyst decision:</b> not yet recorded.', body))
        story.append(Spacer(1, 6))
    story += [P('4. Coverage limitations', h2)] + [P('• ' + e(x), body) for x in model['limitations']]
    story += [P('5. Unresolved errors and warnings', h2)] + ([P('• ' + e(x), body) for x in model['unresolved']] or [P('None recorded.', body)])
    story += [Spacer(1, 10), P(f"Audit reference {e(model['report_id'])} · content SHA-256 {e(model['content_sha256'])}", small), P(e(model['signature']), small)]
    buf = io.BytesIO()

    def footer(c, d):
        c.saveState()
        c.setFont('Helvetica', 7)
        c.setFillColor(colors.HexColor(MUTED))
        c.drawString(15 * mm, 10 * mm, f"{model['case']['ref']} · {model['report_id']} · {config.SIGNATURE}")
        c.drawRightString(195 * mm, 10 * mm, f'Page {d.page}')
        c.setFillColor(colors.HexColor(RED))
        c.rect(15 * mm, 287 * mm, 180 * mm, 1.2 * mm, stroke=0, fill=1)
        c.restoreState()
    SimpleDocTemplate(buf, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=16 * mm, bottomMargin=16 * mm,
                      title=f"AML Investigation Report {model['case']['ref']}").build(story, onFirstPage=footer, onLaterPages=footer)
    return buf.getvalue()


def to_docx(model):
    from docx import Document
    from docx.shared import Pt, RGBColor
    doc = Document()
    st = doc.styles['Normal']
    st.font.name = 'Calibri'
    st.font.size = Pt(10)
    if model.get('_logo'):
        from docx.shared import Mm
        doc.add_picture(io.BytesIO(model['_logo']), height=Mm(12))
    t = doc.add_heading(f"AML Investigation Report — {model['case']['ref']}", 0)
    for r in t.runs:
        r.font.color.rgb = RGBColor(0x17, 0x23, 0x33)
    doc.add_paragraph(f"{model['organisation']} · {model['application']} · Report {model['report_id']} · {model['generated_at']} · {model['generated_by']}")
    if model['demo']:
        doc.add_paragraph('DEMONSTRATION — FICTIONAL DATA. Simulated results are labelled as such.').runs[0].bold = True
    doc.add_paragraph('This report supports, and does not replace, the judgement of an authorised analyst. Preliminary assessments are not identity decisions.')
    doc.add_heading('1. Customer profile', 1)
    tb = doc.add_table(rows=0, cols=2)
    tb.style = 'Light Grid Accent 1'
    for k, v in model['customer'].items():
        row = tb.add_row().cells
        row[0].text, row[1].text = FIELD_LABELS.get(k, k), _fmt(v)
    doc.add_heading('2. Investigation scope', 1)
    for d in model['scope']['documents']:
        doc.add_paragraph(f"{d['filename']} — provider {d['provider']}; {d['pages']} pages; declared {max(d['declared']) if d['declared'] else 'not stated'} / extracted {d['extracted']}; SHA-256 {d['sha256']}", style='List Bullet')
    if model['scope']['sanctions']:
        doc.add_paragraph('Independent sanctions screening: ' + model['scope']['sanctions']['summary'])
    for line in model['checks']:
        doc.add_paragraph(line)
    doc.add_heading('3. Candidates', 1)
    for k in model['candidates']:
        doc.add_heading(f"Candidate #{k['seq']} — {k['name']}", 2)
        for line in k["narrative"]:
            doc.add_paragraph(line)
        doc.add_paragraph(f"Pages {', '.join(map(str, k['pages'] or []))}; provider classification {k['provider_classification']}"
                          + (f"; provider score {k['provider_score']} (not a probability)" if k['provider_score'] else ''))
        doc.add_paragraph(f"Preliminary assessment: {k['preliminary']['label']} — {k['preliminary']['rationale']}")
        tb = doc.add_table(rows=1, cols=5)
        tb.style = 'Light Grid Accent 1'
        for i, h in enumerate(('Attribute', 'Customer', 'Candidate', 'Status', 'Page')):
            tb.rows[0].cells[i].text = h
        for r in k['comparison']:
            c = tb.add_row().cells
            c[0].text, c[1].text, c[2].text, c[3].text, c[4].text = r['attribute'], r['customer'] or '—', r['candidate'] or '—', r['status'], ','.join(map(str, r['pages']))
        pc = k.get('provider_check')
        if pc and pc['items']:
            doc.add_paragraph(f"Provider result check: {pc['headline']}.")
            for i in pc['items']:
                doc.add_paragraph(f"{i['field']} — {i['shows']} → {i['check']}: {i['finding']}", style='List Bullet')
        if model['detailed']:
            for s in k['verification_steps']:
                doc.add_paragraph(s, style='List Bullet')
        for f in k['findings']:
            doc.add_paragraph(f"{'[SIMULATED] ' if f['simulated'] else ''}{f['title']} — {f['publisher']}, {f['published']} · {f['verification']} · {f['url']}", style='List Bullet')
        d = k['decision']
        doc.add_paragraph(f"Analyst decision: {d['decision']} — {d['analyst']}, {d['at']}. Rationale: {_rationale(d)}" if d else 'Analyst decision: not yet recorded.')
    doc.add_heading('4. Coverage limitations', 1)
    for x in model['limitations']:
        doc.add_paragraph(x, style='List Bullet')
    doc.add_heading('5. Unresolved errors and warnings', 1)
    for x in model['unresolved'] or ['None recorded.']:
        doc.add_paragraph(x, style='List Bullet')
    doc.add_paragraph(f"Audit reference {model['report_id']} · content SHA-256 {model['content_sha256']}")
    doc.add_paragraph(model['signature'])
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def to_xlsx(model):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    wb = Workbook()
    ws = wb.active
    ws.title = 'Summary'
    head = Font(bold=True, color='FFFFFF')
    fill = PatternFill('solid', fgColor='172333')
    ws.append(['AML Investigation Report', model['case']['ref']])
    ws.append(['Report ID', model['report_id']])
    ws.append(['Generated', model['generated_at'], model['generated_by']])
    ws.append(['Demonstration data', 'YES — fictional' if model['demo'] else 'No'])
    ws.append([])
    for k, v in model['customer'].items():
        ws.append([FIELD_LABELS.get(k, k), _fmt(v)])
    ws.column_dimensions['A'].width = 30
    ws.column_dimensions['B'].width = 70
    cs = wb.create_sheet('Candidates')
    cols = ['#', 'Name', 'Pages', 'Provider classification', 'Provider score', 'Preliminary assessment', 'Analyst decision', 'Analyst', 'Decided at', 'Rationale', 'Evidence references', 'Follow-up', 'Review group', 'Comparison notes']
    cs.append(cols)
    for k in model['candidates']:
        d = k['decision'] or {}
        cs.append([k['seq'], k['name'], ', '.join(map(str, k['pages'] or [])), k['provider_classification'], k['provider_score'], k['preliminary']['label'],
                   d.get('decision', 'Not recorded'), d.get('analyst'), d.get('at'), d.get('rationale'), ', '.join(map(str,d.get('references') or [])),d.get('follow_up'),k['review_basis'],k['preliminary']['rationale']])
    cmp_ = wb.create_sheet('Comparison')
    cmp_.append(['Candidate #', 'Candidate', 'Attribute', 'Customer', 'Candidate value', 'Status', 'Explanation', 'Pages'])
    for k in model['candidates']:
        for r in k['comparison']:
            cmp_.append([k['seq'], k['name'], r['attribute'], r['customer'], r['candidate'], r['status'], r['explanation'], ', '.join(map(str, r['pages']))])
    pcs = wb.create_sheet('Provider result check')
    pcs.append(['Candidate #', 'Candidate', 'Provider', 'Field', 'Provider shows', 'Check', 'Why', 'Page'])
    for k in model['candidates']:
        for i in (k.get('provider_check') or {}).get('items', []):
            pcs.append([k['seq'], k['name'], i['provider'], i['field'], i['shows'], i['check'], i['finding'], i['page']])
    src = wb.create_sheet('Sources')
    src.append(['Candidate #', 'Title', 'Publisher', 'URL', 'Published', 'Retrieved', 'Verification', 'Simulated', 'Legal stage', 'Analyst comment'])
    for k in model['candidates']:
        for f in k['findings']:
            src.append([k['seq'], f['title'], f['publisher'], f['url'], f['published'], f['retrieved'], f['verification'], 'YES' if f['simulated'] else '', f['legal_stage'], f['comment']])
            if f['url']:
                src.cell(src.max_row, 4).hyperlink = f['url']
    checks=wb.create_sheet('Identity checks')
    checks.append(['Record','Evidence and recommended action'])
    for line in model['checks']:
        checks.append(['Case',line])
    for k in model['candidates']:
        for line in k['narrative']:
            checks.append([k['seq'],line])
    lim = wb.create_sheet('Limitations & errors')
    for x in model['limitations']:
        lim.append(['Limitation', x])
    for x in model['unresolved']:
        lim.append(['Unresolved', x])
    lim.append(['Audit reference', model['report_id'], model['content_sha256']])
    for sheet in wb.worksheets[1:]:
        for c in sheet[1]:
            c.font, c.fill = head, fill
        for col in sheet.columns:
            sheet.column_dimensions[col[0].column_letter].width = min(60, max(12, max(len(str(c.value or '')) for c in col[:50]) + 2))
        for row in sheet.iter_rows(min_row=2):
            for c in row:
                c.alignment = Alignment(wrap_text=True, vertical='top')
    buf = io.BytesIO()
    # Treat external text and analyst notes as literal values in Excel.
    for sheet in wb.worksheets:
        for row in sheet.iter_rows():
            for cell in row:
                if cell.data_type == 'f':
                    cell.data_type = 's'
    wb.save(buf)
    return buf.getvalue()


RENDERERS = {'pdf': (to_pdf, 'application/pdf'), 'docx': (to_docx, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
             'xlsx': (to_xlsx, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), 'html': (to_html, 'text/html; charset=utf-8'),
             'json': (to_json, 'application/json')}
