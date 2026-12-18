"""UBO Check report (PDF) — separate from the company investigation report."""
import html
import io

from .builder import INK, MUTED, RED
from ..ubo import fmt_range


def to_pdf(model):
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
    from reportlab.lib.units import mm
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
    c = model['check']
    e = lambda x: html.escape(str(x if x not in (None, '') else '—'))
    ss = getSampleStyleSheet()
    body = ParagraphStyle('b', parent=ss['BodyText'], fontSize=9, leading=12)
    small = ParagraphStyle('s', parent=body, fontSize=7.5, leading=9.5, textColor=colors.HexColor(MUTED))
    cell = ParagraphStyle('c', parent=body, fontSize=7.5, leading=9.5)
    h1 = ParagraphStyle('h1', parent=ss['Heading1'], fontSize=16, textColor=colors.HexColor(INK))
    h2 = ParagraphStyle('h2', parent=ss['Heading2'], fontSize=12, textColor=colors.HexColor(RED), spaceBefore=10)
    h3 = ParagraphStyle('h3', parent=ss['Heading3'], fontSize=10, textColor=colors.HexColor(INK), spaceBefore=6)
    alert = ParagraphStyle('a', parent=body, backColor=colors.HexColor('#FDECEC'), borderPadding=5, textColor=colors.HexColor('#8A1020'))
    P = lambda t, s=body: Paragraph(t, s)
    ts = TableStyle([('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#DDE4EC')), ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#F3F5F8')),
                     ('VALIGN', (0, 0), (-1, -1), 'TOP')])
    comp = c['company']
    story = [P(f"{e(model['organisation'])} · {e(model['application'])}", small), P(f"UBO Check Report — {e(c['ref'])}", h1),
             P(f"Report {e(model['report_id'])} · generated {e(model['generated_at'])} by {e(model['generated_by'])} · status {e(c['status'])}", small), Spacer(1, 4)]
    if c['is_demo']:
        story.append(P('<b>DEMONSTRATION — FICTIONAL DATA.</b> The register records and the sanctions hit are SIMULATED.', body))
    story.append(P('This report supports, and does not replace, the judgement of an authorised analyst. It never states that an owner is “clear”.', small))
    if not c['completeness']['complete']:
        story += [Spacer(1, 4), P('<b>INCOMPLETE.</b> ' + '<br/>'.join('• ' + e(r) for r in c['completeness']['reasons'][:25]), alert)]

    story += [P('1. Company', h2), Table([[P('<b>Field</b>', cell), P('<b>Value</b>', cell)],
                                         [P('Legal name', cell), P(e(comp['name']), cell)],
                                         [P('Jurisdiction', cell), P(e(comp.get('jurisdiction')), cell)],
                                         [P('Registration number', cell), P(e(comp.get('registration_number')), cell)],
                                         [P('LEI', cell), P(e(comp.get('lei')), cell)],
                                         [P('UBO threshold', cell), P(e(fmt_range([c['threshold'], c['threshold']])), cell)],
                                         [P('Linked company case', cell), P(e(c.get('case_id')), cell)]], colWidths=[45 * mm, 135 * mm], style=ts)]

    story.append(P('2. Sources checked', h2))
    reg = c.get('registry') or {}
    rows = [[P('<b>Source</b>', cell), P('<b>Status</b>', cell), P('<b>Retrieved</b>', cell), P('<b>Detail</b>', cell)]]
    for k, v in (reg.get('sources') or {}).items():
        links = ' '.join(f"<link href='{e(l['url'])}' color='blue'>{e(l['label'])}</link>" for l in v.get('links', []))
        rows.append([P(e(k), cell), P(e(v['status']), cell), P(e(v.get('retrieved_at')), cell),
                     P(e(v.get('message')) + (f"<br/><link href='{e(v['url'])}' color='blue'>{e(v['url'])}</link>" if v.get('url') else '') + ('<br/>' + links if links else ''), cell)])
    if len(rows) == 1:
        rows.append([P('Public register', cell), P('Not checked', cell), P('—', cell), P('The register was not consulted.', cell)])
    story.append(Table(rows, colWidths=[40 * mm, 28 * mm, 30 * mm, 82 * mm], style=ts, repeatRows=1))
    for s in reg.get('statements') or []:
        story.append(P(f"Register statement ({e(s['company'])}): {e(s['statement'])} — notified {e(s.get('notified_on'))}", small))

    story.append(P('3. Owners — declaration compared with the register', h2))
    rows = [[P(f'<b>{h}</b>', cell) for h in ('Owner', 'Type', 'Declared share', 'Register share', 'Comparison', 'Threshold')]]
    for r in c['analysis']:
        txt = e(r['status']) + ''.join('<br/><font color="#B42318">• ' + e(x) + '</font>' for x in r['differences']) + ''.join('<br/>• ' + e(x) for x in r['notes'])
        rows.append([P(e(r['name']) + (f"<br/><font size=6.5>register: {e(r['register_name'])}</font>" if r['register_name'] and r['register_name'] != r['name'] else ''), cell),
                     P(e(r['kind']), cell), P(e(fmt_range(r['effective_declared'])), cell), P(e(fmt_range(r['effective_register'])), cell), P(txt, cell), P(e(r['flag']['label']), cell)])
    story.append(Table(rows, colWidths=[36 * mm, 15 * mm, 20 * mm, 20 * mm, 55 * mm, 34 * mm], style=ts, repeatRows=1))
    story.append(P('Shares are effective shares in the company checked, multiplied through company layers. Register shares are ranges because registers record bands.', small))

    story.append(P('4. Owner details', h2))
    for o in c['declared']:
        parent = next((x['name'] for x in c['declared'] if x['id'] == o.get('parent')), None)
        story.append(P(f"<b>Declared:</b> {e(o['name'])} ({e(o['kind'])}) — share {e(o.get('share'))}%"
                       + (f", through {e(parent)}" if parent else ', direct') + (f"; born {e(o['dob'])}" if o.get('dob') else '')
                       + (f"; nationality {e(o['nationality'])}" if o.get('nationality') else '') + (f"; {e(o['jurisdiction'])} {e(o['registration_number'])}" if o['kind'] == 'company' else '')
                       + (f"; control: {e(o['control'])}" if o.get('control') else '') + f" · source: {e(o.get('source'))}", cell))
    for o in reg.get('owners') or []:
        story.append(P(f"<b>Register:</b> {e(o['name'])} ({e(o['kind'])}) — {e(fmt_range(o.get('share')))}; {e('; '.join(o.get('control') or []))}"
                       + (f"; born {e(o['dob'])}" if o.get('dob') else '') + (f"; nationality {e(o['nationality'])}" if o.get('nationality') else '')
                       + (f"; {e(o.get('jurisdiction'))} {e(o.get('registration_number'))}" if o['kind'] == 'company' else '')
                       + f" · {e(o['source'])}, retrieved {e(o.get('retrieved_at'))}" + (f" · {e(o['layer_note'])}" if o.get('layer_note') else ''), cell))

    story.append(P('5. Screening of each owner', h2))
    for r in c['analysis']:
        s = c['screening'].get(r['key'])
        rs = c['research'].get(r['key'])
        rv = c['reviews'].get(r['key'])
        story.append(P(f"{e(r['name'])} ({e(r['kind'])})", h3))
        story.append(P('<b>Sanctions lists:</b> ' + (e(s['summary']) + f" — screened {e(s['at'])} by {e(s['by'])}" if s else '<font color="#B42318">not screened</font>'), cell))
        if s:
            story.append(P(' · '.join(f"{e(k)}: {e(v['status'])}" for k, v in s['sources'].items()), small))
        if r['kind'] == 'person':
            story.append(P('<b>PEP / adverse media:</b> ' + (f"{e(rs['leads'])} lead(s); run {e(rs['at'])} by {e(rs['by'])}" + (f"; INCOMPLETE: {e(', '.join(rs['failed']))}" if rs['failed'] else '')
                                                          if rs else '<font color="#B42318">not run</font>'), cell))
        fs = [f for f in c['findings'] if f['party'] == r['key']]
        if fs:
            frows = [[P(f'<b>{h}</b>', cell) for h in ('Finding', 'Source / link', 'Retrieved', 'Snippet', 'Analyst status')]]
            for f in fs:
                frows.append([P(('[SIMULATED] ' if f.get('simulated') else '') + e(f['title']), cell),
                              P(e(f['source']) + (f"<br/><link href='{e(f['url'])}' color='blue'>{e(f['url'][:70])}</link>" if f.get('url') else ''), cell),
                              P(e(f.get('retrieved_at')), cell), P(e((f.get('snippet') or '')[:400]), cell),
                              P(f"<b>{e(f['status'])}</b>" + (f"<br/>{e(f['note'])} — {e(f['reviewed_by'])}, {e(f['reviewed_at'])}" if f.get('reviewed_by') else ''), cell)])
            story.append(Table(frows, colWidths=[35 * mm, 40 * mm, 22 * mm, 50 * mm, 33 * mm], style=ts, repeatRows=1))
        story.append(P('<b>Analyst review of this owner:</b> ' + (f"{e(rv['status'])} — {e(rv['note'])} ({e(rv['by'])}, {e(rv['at'])})" if rv else 'not recorded'), cell))

    story.append(P('6. Analyst conclusion and sign-off', h2))
    so = c.get('signoff')
    if so:
        story.append(P(f"<b>{e(so['conclusion'])}</b><br/>{e(so['rationale'])}<br/>Signed off by {e(so['by'])} at {e(so['at'])}"
                       + ('' if so['complete'] else f" — <b>signed off while INCOMPLETE</b> ({len(so['incomplete_reasons'])} open point(s) listed above)."), body))
    else:
        story.append(P('Not signed off.', body))
    for h in c.get('history') or []:
        story.append(P(f"History: {e(h['event'])} by {e(h['by'])} at {e(h['at'])}" + (f" — {e(h.get('reason'))}" if h.get('reason') else ''), small))
    story += [P('7. Limitations', h2)] + [P('• ' + e(x), body) for x in c['limitations']]
    story += [Spacer(1, 8), P(f"Audit reference {e(model['report_id'])} · content SHA-256 {e(model['content_sha256'])}", small), P(e(model['signature']), small)]
    buf = io.BytesIO()

    def footer(cv, d):
        cv.saveState()
        cv.setFont('Helvetica', 7)
        cv.setFillColor(colors.HexColor(MUTED))
        cv.drawString(15 * mm, 10 * mm, f"{c['ref']} · {model['report_id']} · {model['signature']}")
        cv.drawRightString(195 * mm, 10 * mm, f'Page {d.page}')
        cv.setFillColor(colors.HexColor(RED))
        cv.rect(15 * mm, 287 * mm, 180 * mm, 1.2 * mm, stroke=0, fill=1)
        cv.restoreState()
    SimpleDocTemplate(buf, pagesize=A4, leftMargin=15 * mm, rightMargin=15 * mm, topMargin=16 * mm, bottomMargin=16 * mm,
                      title=f"UBO Check Report {c['ref']}").build(story, onFirstPage=footer, onLaterPages=footer)
    return buf.getvalue()
