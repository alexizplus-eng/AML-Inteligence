"""Prioritise active records. Suggestions never change the disposition of a hit."""
import re
from collections import Counter
from datetime import date

from .identity import dates, engine
from .identity.normalize import canonical_token, name_tokens
from .ingestion.providers import bridger_fields, CAND_HDR
from .review import review_state

SENSITIVE = re.compile(
    r'sanction|terror|watch.?list|proliferation|wanted|asset[\s_-]+freez|frozen assets|'
    r'κυρ[ωώ]σ|τρομοκρα|террор|санкци|إرهاب|ارهاب|عقوبات|'
    r'(?<![a-z0-9])(?:sdn|ofac|interpol|ofsi|unsc?[ -]?1267|unsc|isil|isis|daesh|'
    r'al[ -]?qa[e]?da|counter[\s_-]?terrorism|terrorist financing|cft)(?![a-z0-9])', re.I)
TITLES = {
    'positive': 'Positive Match',
    'possible': 'Analyst follow-up',
    'supported': 'Supporting evidence',
    'mixed': 'Mixed evidence',
    'full': 'Full name only',
    'priority': 'Priority checks',
    'different': 'Conflicting details',
    'partial': 'Partial names',
    'other': 'Other name checks',
    'review': 'Decisions in progress',
    'excluded': 'Excluded',
}
ORDER = list(TITLES)


def _parts(value, corporate=False):
    tokens, forms = name_tokens(value, corporate)
    if len(tokens) < 2 or any(len(t) < 2 for t in tokens):
        return None
    return (sorted(canonical_token(t) for t in tokens), sorted(forms))


def _date(value):
    if not re.fullmatch(r'(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{4})', str(value).strip()):
        return None
    d = dates.parse(value)
    if d.precision != 'day' or d.approximate or d.alternatives or not d.month:
        return None
    try:
        dt = date(d.year, d.month, d.day)
        return dt if dt <= date.today() else None
    except (TypeError, ValueError):
        return None


def _values(k, key):
    return [v for v in k.get('attributes', {}).get(key, []) if v.get('value')]


def _own_lines(k):
    lines = k.get('lines', [])
    if (k.get('provider_claims') or {}).get('provider') != 'Bridger Insight XG':
        return []
    start = next((i for i,l in enumerate(lines) if CAND_HDR.match(l['text'])), None)
    if start is None:
        return lines
    end = next((i for i,l in enumerate(lines[start+1:],start+1) if CAND_HDR.match(l['text'])),len(lines))
    # Older imports also stored the preceding tail and next record's introductory comments.
    def fields(block):
        return any(re.match(r'^(?:Match Summary|Reason Listed:|Country:|Proprietary UID:|Gender:|AKAs$|Addresses$|https?://)', l['text'], re.I)
                   for l in block)
    tail = next((i for i in range(end-1,start,-1) if re.match(r'^Comments\b.*\bSource:',lines[i]['text'])),None)
    if tail is not None and not fields(lines[tail+1:end]):
        end = tail
    return lines[start if fields(lines[:start]) else 0:end]


def _extra(k):
    """Read previously missed fields on existing imports without altering signed evidence or edits."""
    if (k.get('provider_claims') or {}).get('provider') != 'Bridger Insight XG' or k.get('parent_ids'):
        return []
    edited = {h.get('key') for h in k.get('history', [])}
    return [dict(key=key, value=value, page=line.get('page'), line=line.get('line'), evidence=line['text'])
            for key, value, line in bridger_fields(_own_lines(k))
            if key not in edited and value not in [v['value'] for v in _values(k, key)]]


def assess(profile, k):
    assessment = k.get('assessment') or {}
    decision = k.get('decision') or {}
    state = review_state(assessment, decision)
    rows = {r['key']: r for r in assessment.get('attributes', [])}
    name = rows.get('name', {}).get('status_key')
    kind = (assessment.get('preliminary') or {}).get('key')
    extra = _extra(k)
    updated = None
    if extra:
        attrs = dict(k['attributes'])
        for x in extra:
            attrs[x['key']] = [*attrs.get(x['key'], []), dict(x, source='report line', document=k.get('document_id'))]
        updated = engine.assess(profile, dict(k,attributes=attrs))
        updated['method'] += ' · includes recovered report lines'
        rows = {r['key']:r for r in updated['attributes']}
        name = rows.get('name', {}).get('status_key', name)
        kind = updated['preliminary']['key']
        assessment = updated
        state = review_state(assessment, decision)
    corp = profile.get('subject_type') == 'corporate'
    parts = [_parts(n, corp) for n in engine._customer_values(profile, 'name')]
    full = next((v for v in _values(k, 'name') + _values(k, 'aliases') +
                 [x for x in extra if x['key'] == 'aliases']
                 if (key := _parts(v['value'], corp)) and key in parts), None)
    own = _own_lines(k)
    reason = next((dict(value=l['text'].partition(':')[2].strip(),page=l.get('page'),evidence=l['text'])
                   for l in own if l['text'].startswith('Reason Listed:') and l['text'].partition(':')[2].strip()),None)
    contaminated = bool(own and len(own) < len(k.get('lines', [])) and any(
        l['text'].startswith('Reason Listed:') for l in k['lines'][:k['lines'].index(own[0])]))
    fields = () if contaminated else ('reason_listed', 'risk_category', 'notes')
    signals = [v['value'] for field in fields+('occupation','associations','programme','program','designation') for v in _values(k, field)]
    sensitive = any(SENSITIVE.search(v) for v in signals) or bool(SENSITIVE.search(str(k.get('provider_classification') or '')))
    record_lines=own if (k.get('provider_claims') or {}).get('provider')=='Bridger Insight XG' else k.get('lines',[])
    risk_line = next((l for l in record_lines if SENSITIVE.search(l.get('text',''))),None)
    sensitive = sensitive or bool(risk_line) or contaminated
    strong = [r for key, r in rows.items() if key != 'entity_type' and r.get('strength') == 'strong'
              and r['status_key'] in ('exact', 'partial', 'variation')]
    corroborated = any(r['status_key'] == 'exact' for r in strong)
    pending = not decision or decision.get('decision') == 'Pending Review'
    detail = (assessment.get('preliminary') or {}).get('rationale', '')
    if state['complete']:
        code = 'positive' if state['group'] == 'matches' else 'excluded'
    elif not pending:
        code = 'possible' if state['group'] == 'matches' else 'review'
    elif kind in ('strong', 'possible'):
        code = 'supported'
    elif strong:
        code = 'mixed'
        detail = 'Check ' + ', '.join(r['label'] for r in strong) + ' against the other details. ' + detail
        state.update(group='matches', label='Possible Match', next='Verify the shared or similar identifiers and resolve the differences before deciding.')
    elif kind == 'conflicting':
        code = 'different'
    elif full and k.get('document_id') and kind == 'insufficient':
        code = 'full'
        detail = ('The full name or a listed alias agrees after spelling and word order checks. '
                  'There is no matching strong identifier. This is a lead only.')
        state.update(group='matches', label='Possible Match',
                     next='Compare the listed role and location. Verify the date of birth or an official ID before confirming identity.')
    elif sensitive or k.get('finding_count'):
        code = 'priority'
    elif name in ('partial', 'variation'):
        code = 'partial'
    else:
        code = 'other'

    # Only a human can decide. No group exclusions for missing, mixed, ambiguous or sensitive evidence.
    action = None
    prior = k.get('prior_clearance') or {}
    dob = rows.get('dob', {})
    raw = _values(k, 'dob')
    left = _date(profile.get('dob'))
    right = _date(raw[0]['value']) if len(raw) == 1 else None
    if pending and not k.get('draft') and not k.get('finding_count') and not sensitive and not strong:
        if prior.get('status') == 'unchanged' and _values(k, 'reference_id') and not extra and code not in ('supported', 'mixed'):
            action = 'reuse'
        elif (code == 'different' and not prior and not k.get('parent_ids')
              and left and right and left.year != right.year and dob.get('status_key') == 'contradictory'
              and k.get('document_id') and ((raw[0].get('source') == 'analyst-verified' and raw[0].get('provider_reference'))
                   or (raw[0].get('page') and raw[0].get('source') == 'extracted' and not k.get('warnings')))
              and raw[0].get('evidence') and not any(r['status_key'] in ('exact', 'partial', 'variation')
                  for key, r in rows.items() if key not in ('entity_type', 'gender', 'name'))):
            action = 'verify_dob'
    if pending and not k.get('draft') and not action and code in ('partial', 'other', 'full', 'priority', 'different'):
        action = 'request'
    return dict(code=code, title=TITLES[code], detail=detail, sensitive=sensitive, exact_identifier=corroborated,
                rank=ORDER.index(code)*4 + (0 if sensitive else 2) + (0 if corroborated else 1),
                full_name=full, extra=extra, updated=updated, risk_line=risk_line, reason=reason, check_boundary=contaminated, action=action, state=state)


def apply(profile, k):
    t = assess(profile, k)
    k['review'] = t.pop('state')
    updated = t.pop('updated')
    if updated:
        # The stored source and analyst corrections remain untouched.
        k['assessment'] = updated
        from .casesummary import suggestion
        k['suggestion'] = suggestion(updated)
    if t['code'] in ('full','mixed') and 'suggestion' in k:
        k['suggestion'].update(outcome='Possible Match', why=t['detail'])
    k['triage'] = t


def summary(ks):
    return dict(total=len(ks), groups=dict(Counter(k['triage']['code'] for k in ks)),
                matching_identifier=sum(k['triage']['exact_identifier'] for k in ks),
                missing_dob=sum(not _values(k, 'dob') for k in ks),
                priority=sum(k['triage']['sensitive'] and not k['review']['complete'] for k in ks),
                recovered_aliases=sum(any(x['key'] == 'aliases' for x in k['triage']['extra']) for k in ks))

