"""Provider-agnostic screening-report parser with page-level provenance.

Principles
* Every extracted attribute keeps its page number, line number and the exact supporting line.
* A candidate block runs from one recognised candidate header to the next, **across page breaks**.
* Source / listing / update / enforcement dates are stored as ``source_dates`` and never as date of birth.
* Provider scores are stored as provider similarity scores, never as identity probability.
* Declared candidate counts and "Page X of Y" markers are reconciled; discrepancies become warnings.
* Report text is untrusted data. Instruction-like text is flagged, never acted upon.
* Layouts that are not recognised produce warnings and remain available for manual extraction.

This parser recognises common labelled layouts. It has not been validated against real LexisNexis or
WorldCompliance exports; analysts must check extractions against the original page.
"""
import re
from collections import Counter

URL_RE = re.compile(r'https?://[^\s<>"“”\]\)]+', re.I)

CLASSES = {
    'positive match': 'Positive Match', 'true match': 'Positive Match', 'true positive': 'Positive Match', 'confirmed match': 'Positive Match',
    'possible match': 'Possible Match', 'potential match': 'Possible Match', 'partial match': 'Possible Match',
    'false positive': 'False Positive', 'false match': 'False Positive', 'no match': 'False Positive',
    'pending review': 'Pending Review', 'unresolved': 'Pending Review', 'open': 'Pending Review', 'not reviewed': 'Pending Review',
    'insufficient information': 'Insufficient Information',
}

_NAME_HEADER = re.compile(
    r'^\s*(?:potential candidate|candidate(?: name)?|listed name|match(?:ed)? name|profile name|entity name|subject name|hit name'
    r'|(?:match|record|hit|result|candidate)\s*#?\s*\d{1,4})\s*[:\-–]\s*(?P<name>\S.{0,158})$', re.I)
_NUMBERED_SCORE = re.compile(
    r'^\s*(?P<num>\d{1,4})[.)]\s+(?P<name>\S.{0,158}?)\s+(?:score|match score|match strength|strength)\s*[:=]?\s*(?P<score>\d{1,3}(?:\.\d+)?)\s*%?\s*$', re.I)
_NUMBERED_ONLY = re.compile(r'^\s*(?P<num>\d{1,4})[.)]\s+(?P<name>[^\d:][^:]{1,120})$')
_SCORE_LINE = re.compile(r'^\s*(?:score|match score|match strength)\s*[:=]?\s*(\d{1,3}(?:\.\d+)?)\s*%?\s*$', re.I)
_RECORD_OF = re.compile(r'^\s*(?:record|match|result|hit|profile|candidate)\s*#?\s*(\d{1,5})\s+(?:of|/)\s+(\d{1,5})\s*$', re.I)
_FALLBACK_NAME = re.compile(r'^\s*(?:name|full name)\s*:\s*(?P<name>\S.{0,158})$', re.I)

_COUNT_PATTERNS = [
    re.compile(r'\b(\d{1,5})\s+(?:potential\s+|possible\s+)?(?:matches|match|hits|hit|results|candidates|records|profiles)\s+(?:found|returned|identified|listed)', re.I),
    re.compile(r'\b(?:total|number of)\s+(?:matches|hits|results|candidates|records|profiles)\s*[:=]?\s*(\d{1,5})\b', re.I),
    re.compile(r'^\s*(?:matches|hits|results|candidates)\s*:\s*(\d{1,5})\s*$', re.I),
]
_PAGE_OF = re.compile(r'\bpage\s+(\d{1,4})\s*(?:of|/)\s*(\d{1,4})\b', re.I)

# Order matters: more specific labels first. Values are (key, label regex).
FIELDS = [
    ('source_dates', r'(?:source date|date listed|listed on|listing date|date added|date entered|entered(?: date)?|last updated|update[d]?(?: date)?|profile updated|last modified|modified(?: date)?|created(?: date)?|date of designation|designation date|designated on|enforcement date|date of action|action date|publication date|published|report date|screening date|date of report|record date|entry date|as of date|date of listing|sanction date)'),
    ('dob', r'(?:candidate\s+)?(?:date of birth|d\.?o\.?b\.?|birth ?date|birth year|year of birth|born(?: on)?)'),
    ('place_of_birth', r'(?:place of birth|p\.?o\.?b\.?|birth ?place|born in|city of birth|country of birth)'),
    ('incorporation_date', r'(?:incorporation date|date of incorporation|incorporated(?: on)?|date of registration|registration date|founded)'),
    ('aliases', r'(?:aliases|alias|a\.?k\.?a\.?|also known as|alternative names?|other names?|name variations?|spelling variations?|low quality aliases|alternate names?|weak aka|strong aka|former names?)'),
    ('nationality', r'(?:nationalit(?:y|ies)|citizenship|citizen of)'),
    ('residence', r'(?:country of residence|residence country|residence|resident in|country)'),
    ('jurisdiction', r'(?:jurisdiction|country of incorporation|registered in|incorporated in)'),
    ('address', r'(?:addresses|address|registered address|location|locations)'),
    ('gender', r'(?:gender|sex)'),
    ('entity_type', r'(?:entity type|record type|subject type|candidate type|customer type|profile type|type)'),
    ('lei', r'(?:lei|legal entity identifier)'),
    ('registration_number', r'(?:company registration number|registration number|registration no\.?|company number|company no\.?|reg\.? no\.?|business registration number)'),
    ('id_number', r'(?:passport(?: number| no\.?)?|national id(?: number)?|id number|identification number|identity number|tax id|document number|national identification number)'),
    ('reference_id', r'(?:reference id|reference number|reference|ref\.?|record id|profile id|entity id|uid|worldcompliance id|world-check id|list id|number|id)'),
    ('provider_classification', r'(?:match status|match result|match classification|match decision|provider status|resolution|disposition|review status|status)'),
    ('provider_score', r'(?:match score|score|match strength|strength|similarity|match %|match percentage)'),
    ('reason_listed', r'(?:reason listed|reason for listing|listing reason|reason|sanctions? programs?|programmes?|programs?|source list|sanctions? list|list name|list)'),
    ('risk_category', r'(?:risk category|categories|category|sub-?category|risk|keywords|classification|pep tier|pep status)'),
    ('occupation', r'(?:occupation|profession|position|positions|function|role|title|business activity|industry|employer)'),
    ('associations', r'(?:associates|associations|associated (?:entities|persons|individuals)|linked (?:to|entities|persons)|related (?:to|parties|entities)|relatives|connections|family members)'),
    ('notes', r'(?:profile notes|notes|remarks|comments|additional information|further information|other information|biography|summary|details|description|information)'),
    ('sources', r'(?:sources?|urls?|links?|example source|test source|source references?|external sources?)'),
    ('other_dates', r'(?:date)'),
    ('name', r'(?:full name|name|primary name|legal name|company name)'),
]
_FIELD_RES = [(k, re.compile(r'^\s*' + rx + r'\s*[:=]\s*(?P<v>.*)$', re.I)) for k, rx in FIELDS]
_SEGMENT_SPLIT = re.compile(r'\s{3,}|\t+|\s\|\s')
# Distinctive labels that may follow another field on the same extracted line (table layouts lose their spacing).
_INLINE_LABELS = re.compile(
    r'\s(?=(?:date of birth|d\.o\.b\.?|dob|place of birth|pob|year of birth|nationality|nationalities|citizenship|country of residence|'
    r'residence|gender|sex|entity type|record type|passport(?: number| no\.?)?|national id|id number|registration number|lei|'
    r'reference id|record id|profile id|match status|match score|score|aliases|aka|also known as|occupation|position|category|'
    r'risk category|date listed|listed on|last updated|source date|reason listed|programme|program|jurisdiction|incorporation date)\s*:)', re.I)
_NO_SPLIT = {'notes', 'associations', 'reason_listed'}
MULTILINE = {'notes', 'associations', 'aliases', 'address', 'reason_listed', 'occupation'}

INJECTION = re.compile(
    r'(ignore (?:all |any )?(?:previous|prior|above|earlier) (?:instructions|prompts?)|disregard (?:the )?(?:above|previous|instructions)'
    r'|system prompt|you are (?:now )?(?:an? )?(?:ai|assistant|chatgpt|language model)|as an ai|act as\b|new instructions?:'
    r'|(?:mark|classify|treat|label) (?:this|the|all) (?:candidate|customer|record|match)(?:es|s)? as'
    r'|do not (?:report|flag|escalate|mention)|override (?:the )?(?:decision|screening|rules?)|<\s*/?\s*(?:script|system|instruction)'
    r'|auto-?clear|approve (?:this|the) customer)', re.I)

PROVIDER_HINTS = [('LexisNexis', re.compile(r'lexis\s*nexis|bridger|lexisnexis risk', re.I)),
                  ('WorldCompliance', re.compile(r'world\s*compliance', re.I)),
                  ('Refinitiv World-Check', re.compile(r'world-?check|refinitiv', re.I)),
                  ('Dow Jones', re.compile(r'dow jones risk|factiva', re.I))]


def _match_field(segment):
    for key, rx in _FIELD_RES:
        m = rx.match(segment)
        if m:
            return key, m.group('v').strip()
    return None, None


def _classify(value):
    v = ' '.join(re.sub(r'[^a-z ]', ' ', value.lower()).split())
    return CLASSES.get(v)


def _header(lines, i, fallback):
    """Return (name, score, record_of) if line i starts a candidate block."""
    line = lines[i]
    m = _NUMBERED_SCORE.match(line)
    if m:
        return m.group('name').strip(' -–:'), m.group('score'), None
    m = _NAME_HEADER.match(line)
    if m:
        name = m.group('name').strip()
        if not _classify(name):
            return name, None, None
    m = _RECORD_OF.match(line)
    if m:
        return '', None, (int(m.group(1)), int(m.group(2)))
    m = _NUMBERED_ONLY.match(line)
    if m:
        for j in (1, 2):
            if i + j < len(lines) and _SCORE_LINE.match(lines[i + j]):
                return m.group('name').strip(), _SCORE_LINE.match(lines[i + j]).group(1), None
    if fallback:
        m = _FALLBACK_NAME.match(line)
        if m:
            return m.group('name').strip(), None, None
    return None


def parse(pages, formats=None):
    """pages: list of dicts {page, text}. formats: dedicated provider readers switched on (None = all). Returns structured extraction result."""
    result = dict(candidates=[], warnings=[], injection=[], declared_counts=[], provider_hint=None,
                  unassigned=[], boilerplate=[], page_markers=[])
    all_text = '\n'.join(p.get('text', '') for p in pages)
    for name, rx in PROVIDER_HINTS:
        if rx.search(all_text):
            result['provider_hint'] = name
            break

    page_lines = {p['page']: [l.rstrip() for l in p.get('text', '').split('\n')] for p in pages}
    # Repeated running headers/footers (non-field lines on most pages) are ignored for block assignment.
    n_pages = len(pages)
    counter = Counter()
    for lines in page_lines.values():
        for l in set(x.strip() for x in lines if x.strip()):
            counter[l] += 1
    boiler = set()
    if n_pages >= 2:
        from ..identity.context import PATTERNS, OFFICE, RELATIVE
        for l, c in counter.items():
            if c >= max(2, int(n_pages * 0.6 + 0.5)) and not _match_field(l)[0] and not _NUMBERED_SCORE.match(l) and not _NAME_HEADER.match(l):
                # Common relatives and roles can recur on many distinct records.
                if any(rx.match(l) for _, rx in PATTERNS) or OFFICE.search(l) or RELATIVE.search(l):
                    continue
                boiler.add(l)
    result['boilerplate'] = sorted(boiler)[:50]

    # Declared counts and page markers.
    declared = []
    for pno, lines in page_lines.items():
        for idx, l in enumerate(lines, 1):
            for rx in _COUNT_PATTERNS:
                for m in rx.finditer(l):
                    declared.append(int(m.group(1)))
            m = _RECORD_OF.match(l)
            if m:
                declared.append(int(m.group(2)))
            for m in _PAGE_OF.finditer(l):
                result['page_markers'].append((pno, int(m.group(1)), int(m.group(2))))
            if INJECTION.search(l):
                result['injection'].append(dict(page=pno, line=idx, text=l.strip()[:300]))
    result['declared_counts'] = sorted(set(declared))

    from . import providers
    adapted = providers.parse(pages, enabled=formats)
    if adapted and adapted.get('switched_off'):
        result['warnings'].append(f"This looks like a {adapted['switched_off']} report, but its dedicated reader is switched off "
                                  "(Settings → Report formats). The general reader was used — check every listed person against the PDF.")
        adapted = None
    if adapted:
        result['provider_hint'] = adapted['provider']
        result['customer'] = adapted['customer']
        result['declared_counts'] = adapted['declared_counts'] or result['declared_counts']
        result['warnings'] += adapted['warnings']
        result['unassigned'] = []
        return _finalise(result, [dict(c, adapter=True) for c in adapted['candidates']], n_pages)

    any_header = any(_header(lines, i, False) for lines in page_lines.values() for i in range(len(lines)))
    fallback = not any_header

    current = None
    blocks = []
    last_field = None

    def start(name, score, page, line_no, text, record_of=None):
        nonlocal current, last_field
        if current:
            blocks.append(current)
        current = dict(name=name, provider_score=score, pages=[page], start=dict(page=page, line=line_no),
                       lines=[dict(page=page, line=line_no, text=text.strip())], attributes={}, record_of=record_of,
                       header_text=text.strip())
        if name:
            current['attributes'].setdefault('name', []).append(dict(value=name, page=page, line=line_no, evidence=text.strip(), source='extracted'))
        if score:
            current['attributes'].setdefault('provider_score', []).append(dict(value=score, page=page, line=line_no, evidence=text.strip(), source='extracted'))
        last_field = None

    def add(key, value, page, line_no, text):
        if not value:
            return
        current['attributes'].setdefault(key, []).append(dict(value=value, page=page, line=line_no, evidence=text.strip(), source='extracted'))

    for p in pages:
        pno = p['page']
        lines = page_lines[pno]
        for i, raw in enumerate(lines):
            line_no = i + 1
            text = raw.strip()
            if not text:
                last_field = None if (last_field and last_field[0] not in MULTILINE) else last_field
                continue
            if text in boiler or _PAGE_OF.fullmatch(text) or re.fullmatch(r'(?:page\s+)?\d{1,4}', text, re.I):
                continue
            h = _header(lines, i, fallback)
            if h is not None:
                name, score, rec = h
                if rec and current and not current['name'] and current.get('record_of') and len(current['lines']) <= 1:
                    current['record_of'] = rec
                    continue
                start(name, score, pno, line_no, text, rec)
                continue
            if current is None:
                k, v = _match_field(text)
                if k and k not in ('other_dates', 'notes', 'sources', 'name'):
                    result['unassigned'].append(dict(page=pno, line=line_no, text=text[:300]))
                continue
            if pno not in current['pages']:
                current['pages'].append(pno)
            current['lines'].append(dict(page=pno, line=line_no, text=text))
            if _SCORE_LINE.match(text) and not current['attributes'].get('provider_score'):
                add('provider_score', _SCORE_LINE.match(text).group(1), pno, line_no, text)
                continue
            cls = _classify(text)
            if cls:
                add('provider_classification', cls, pno, line_no, text)
                continue
            matched_any = False
            segments = []
            for part in [x for x in _SEGMENT_SPLIT.split(text) if x.strip()]:
                first_key, _ = _match_field(part)
                segments += [part] if first_key in _NO_SPLIT else [x for x in _INLINE_LABELS.split(part) if x.strip()]
            for seg in segments:
                k, v = _match_field(seg)
                if not k:
                    continue
                matched_any = True
                if k == 'name':
                    if not current['name']:
                        current['name'] = v
                        add('name', v, pno, line_no, text)
                    elif v and v.lower() != current['name'].lower():
                        add('aliases', v, pno, line_no, text)
                    last_field = None
                    continue
                if k == 'provider_classification':
                    c = _classify(v)
                    if c:
                        add('provider_classification', c, pno, line_no, text)
                    else:
                        add('notes', f'Status: {v}', pno, line_no, text)
                    last_field = None
                    continue
                if k == 'provider_score':
                    m = re.search(r'\d{1,3}(?:\.\d+)?', v)
                    add('provider_score', m.group(0) if m else v, pno, line_no, text)
                    continue
                if k == 'reference_id' and URL_RE.match(v):
                    k = 'sources'
                if k == 'aliases' and v:
                    for a in re.split(r';|\|', v):
                        add('aliases', a.strip(), pno, line_no, text)
                else:
                    add(k, v, pno, line_no, text)
                last_field = (k, bool(v))
            if not matched_any and last_field and (last_field[0] in MULTILINE or not last_field[1]):
                k = last_field[0]
                if k == 'aliases':
                    for a in re.split(r';|\|', text):
                        add('aliases', a.strip(), pno, line_no, text)
                else:
                    add(k, text, pno, line_no, text)
                last_field = (k, True)
    if current:
        blocks.append(current)
    return _finalise(result, blocks, n_pages)


def _finalise(result, blocks, n_pages):
    for seq, b in enumerate(blocks, 1):
        attrs = b['attributes']
        warnings = list(b.get('warnings') or []) if b.get('adapter') else []
        for u in [] if b.get('adapter') else URL_RE.findall('\n'.join(l['text'] for l in b['lines'])):
            u = u.rstrip('.,;)]')
            src = next((l for l in b['lines'] if u in l['text']), b['lines'][0])
            attrs.setdefault('urls', [])
            if u not in [x['value'] for x in attrs['urls']]:
                attrs['urls'].append(dict(value=u, page=src['page'], line=src['line'], evidence=src['text'], source='extracted'))
        if not b['name']:
            warnings.append('No candidate name recognised — enter it manually from the original page.')
        classes = {x['value'] for x in attrs.get('provider_classification', [])}
        if len(classes) > 1:
            warnings.append('Contradictory provider classifications in this block: ' + ', '.join(sorted(classes)) + '.')
        if len(attrs.get('dob', [])) > 1:
            warnings.append('Several dates of birth reported — the source may list alternatives.')
        if attrs.get('other_dates'):
            warnings.append('Unlabelled date(s) found; they are NOT treated as date of birth.')
        attr_pages = sorted({v['page'] for vals in attrs.values() for v in vals})
        if len(attr_pages) > 1:
            warnings.append(f'Candidate attributes extracted from pages {attr_pages[0]}–{attr_pages[-1]}; check that the continuation belongs to this candidate.')
        result['candidates'].append(dict(
            seq=seq, name=b['name'] or f'Unnamed candidate {seq}', pages=b['pages'], start=b['start'],
            attributes=attrs, lines=b['lines'],
            provider_classification=(attrs.get('provider_classification') or [{}])[0].get('value', 'Not reported') if len(classes) <= 1 else 'Ambiguous',
            provider_score=(attrs.get('provider_score') or [{}])[0].get('value'),
            warnings=warnings, **({'provider_claims': b['provider_claims']} if b.get('provider_claims') else {})))

    found = len(result['candidates'])
    if result['declared_counts']:
        if len(result['declared_counts']) > 1:
            result['warnings'].append('The report states different candidate counts (' + ', '.join(map(str, result['declared_counts'])) + '). Reconcile manually.')
        if max(result['declared_counts']) != found:
            result['warnings'].append(f'Report states {max(result["declared_counts"])} candidate(s) but {found} were extracted. '
                                      'Check the original for missing or merged records and add them manually.')
    elif found:
        result['warnings'].append('The report does not state a candidate count; completeness could not be reconciled automatically.')
    if not found:
        result['warnings'].append('No candidate records were recognised. The layout may be unsupported — use manual extraction.')
    totals = {t for _, _, t in result['page_markers']}
    if totals and max(totals) != n_pages:
        result['warnings'].append(f'Page markers indicate {max(totals)} page(s) but the file has {n_pages}. Pages may be missing.')
    seen_pages = sorted({x for _, x, _ in result['page_markers']})
    if seen_pages and totals:
        missing = sorted(set(range(1, max(totals) + 1)) - set(seen_pages))
        if missing and len(seen_pages) > 1:
            result['warnings'].append('Page numbers not found in the document: ' + ', '.join(map(str, missing[:20])) + '.')
    if result['unassigned']:
        result['warnings'].append(f'{len(result["unassigned"])} labelled line(s) appear before the first candidate (report header) and were not attributed to any candidate.')
    if result['injection']:
        result['warnings'].append(f'{len(result["injection"])} line(s) contain instruction-like text. Treated as untrusted data and ignored — review the document’s origin.')
    return result
