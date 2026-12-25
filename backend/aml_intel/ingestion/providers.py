"""Provider-specific readers for the screening report formats used at XM:

* LexisNexis **Bridger Insight XG** — Result Summary / Record Details / Screening List Report
* LSEG **World-Check** — Match Details Report (one record, with a Client vs World-Check comparison table)
* LexisNexis **WorldCompliance** — online profile print-out

Each reader returns the customer data the provider was given (so the case profile can be pre-filled and checked)
and the listed candidate(s) with page/line provenance in the same structure as the generic parser.
Layouts were built from real exports supplied by the analyst (December 2026); unknown layouts fall back to the
generic parser.
"""
import re

URL = re.compile(r'https?://\S+')
NA = {'not available', 'n/a', 'na', 'none', 'unknown', '-', ''}


def _lines(pages):
    out = []
    for p in pages:
        for i, l in enumerate((p.get('text') or '').split('\n'), 1):
            t = ' '.join(l.split())
            if t:
                out.append(dict(page=p['page'], line=i, text=t))
    return out


def _val(v, line, key_note=None):
    d = dict(value=v.strip(), page=line['page'], line=line['line'], evidence=line['text'], source='extracted')
    if key_note:
        d['note'] = key_note
    return d


def _add(attrs, key, value, line, note=None):
    value = ' '.join(str(value or '').split()).strip(' ;,')
    if not value or value.lower() in NA:
        return
    if value in [x['value'] for x in attrs.get(key, [])]:
        return
    attrs.setdefault(key, []).append(_val(value, line, note))


def _join_urls(lines):
    """Re-join URLs that wrapped onto the next line."""
    urls = []
    for i, l in enumerate(lines):
        for m in URL.finditer(l['text']):
            u = m.group(0)
            j = i + 1
            while j < len(lines) and m.end() == len(l['text']) and re.fullmatch(r'[-\w./%?=&#~]+', lines[j]['text']) and not lines[j]['text'].startswith('http') \
                    and not re.match(r'\d{1,2}-[A-Z][a-z]{2}-\d{4}', lines[j]['text']) and len(lines[j]['text']) > 8:
                u += lines[j]['text']
                j += 1
                break
            urls.append((u.rstrip('.,;)'), l))
    return urls


def _candidate(seq, name, block, attrs, classification='Not reported', score=None, warnings=None):
    pages = sorted({l['page'] for l in block}) or [1]
    start = dict(page=block[0]['page'], line=block[0]['line']) if block else dict(page=1, line=1)
    return dict(seq=seq, name=name, pages=pages, start=start, attributes=attrs, lines=block,
                provider_classification=classification, provider_score=score, warnings=warnings or [])


def _tables(pages, header):
    for p in pages:
        for t in p.get('tables') or []:
            if t['headers'][0] == header:
                return p['page'], t['rows']
    return None, []


WC_UID = re.compile(r'\bWORLD[- ]CHECK(?: ONE)? (?:RECORD )?UID:\s*(\S+)', re.I)
WC_REPORT = re.compile(r'\bWORLD[- ]CHECK(?: ONE)? MATCH DETAILS REPORT\b', re.I)
WCO_UID = re.compile(r'^Entity ID\s*:?\s+(\S+)', re.I | re.M)


def detect(pages):
    head = '\n'.join((p.get('text') or '')[:3000] for p in pages[:3])
    if re.search(r'Bridger Insight', head):
        return 'Bridger Insight XG (LexisNexis)'
    if WC_REPORT.search(head) or WC_UID.search(head):
        return 'World-Check (LSEG)'
    if re.search(r'WorldCompliance|worldcompliance\.com', '\n'.join((p.get('text') or '') for p in pages)) and re.search(r'First Name|Entity ID', head):
        return 'WorldCompliance (LexisNexis)'
    return None


# --------------------------------------------------------------------------------------------- Bridger
CAND_HDR = re.compile(r'^(\d{1,5})\.\s+(.+?)\s+Score:\s*([\d.]+)\s*-\s*(.+)$')
ENTITY_TYPES = {'individual', 'entity', 'organization', 'organisation', 'vessel', 'aircraft', 'company', 'unknown'}


def bridger_fields(lines):
    """Some exports have whitespace after AKA and a colon after Occupation."""
    for line in lines:
        text = line.get('text', '')
        alias = re.fullmatch(r'AKA(?:\s*:\s*|\s+)([^:|]{2,180})', text, re.I)
        if alias and any(c.isalpha() for c in alias[1]) and alias[1].casefold() not in NA:
            yield 'aliases', alias[1].strip(), line
        job = re.fullmatch(r'Occupation:\s*(.{2,500})', text, re.I)
        if job and job[1].casefold() not in NA:
            yield 'occupation', job[1].strip(), line


def _bridger(pages):
    L = _lines(pages)
    customer, warnings = {}, []
    hdr_idx = [i for i, l in enumerate(L) if CAND_HDR.match(l['text'])]
    first_cand = hdr_idx[0] if hdr_idx else len(L)
    for l in L[:first_cand]:
        t = l['text']
        m = re.match(r'^(?:Name:?\s*)?(.+?)\s+Alert ID:\s*(\d+)', t)
        if m and 'full_name' not in customer and len(m.group(1)) > 2:
            customer['full_name'] = _val(m.group(1), l)
            customer['alert_id'] = _val(m.group(2), l)
        m = re.search(r'\bDOB:?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{4}-\d{2}-\d{2})', t)
        if m and 'dob' not in customer:
            customer['dob'] = _val(m.group(1), l)
        m = re.match(r'^Account ID:?\s*(\d{4,})', t) or re.match(r'^Account\s+(\d{4,})$', t)
        if m and 'customer_ref' not in customer:
            customer['customer_ref'] = _val(m.group(1), l)
        m = re.match(r'^Current Address\s+(.+?)(?:\s+SSN.*)?$', t)
        if m and 'residence_country' not in customer:
            customer['residence_country'] = _val(m.group(1), l)
        m = re.match(r'^(National|Passport|Tax|Driver.?s? License|Other|SSN)\s+([A-Z0-9][A-Z0-9-]{3,})$', t)
        if m and m.group(1) != 'Account':
            customer.setdefault('id_numbers', []).append(dict(type={'National': 'National ID'}.get(m.group(1), m.group(1)), number=m.group(2),
                                                             page=l['page'], line=l['line'], evidence=t))
        m = re.match(r'^Division:?\s*(\S+)', t) or re.search(r'Division\s+(\S+)\s+DOB', t)
        if m and 'division' not in customer:
            customer['division'] = _val(m.group(1), l)
        m = re.match(r'^(Citizenship|Nationality):?\s+(.+)$', t)
        if m and 'nationalities' not in customer:
            customer['nationalities'] = _val(m.group(2), l)
    declared = [int(m.group(1)) for l in L for m in [re.match(r'^(\d{1,4}) Records?$', l['text'])] if m]
    by_page = {}
    for hi in hdr_idx:
        by_page.setdefault(L[hi]['page'], []).append(hi)
    tables = {p['page']: [t['rows'] for t in p.get('tables') or []
                          if (t.get('headers') or [''])[0] == 'Input Information'] for p in pages}
    starts = []
    for i, hi in enumerate(hdr_idx):
        lower = hdr_idx[i - 1] + 1 if i else 0
        starts.append(next((j for j in range(hi - 1, lower - 1, -1)
                            if re.match(r'^Comments\b.*\bSource:', L[j]['text'])), hi))
        if any(re.match(r'^(?:Match Summary|Reason Listed:|Country:|Proprietary UID:|Gender:|AKAs$|Addresses$|https?://)', l['text'], re.I)
               for l in L[starts[-1]+1:hi]):
            starts[-1] = hi
    cands = []
    for ci, hi in enumerate(hdr_idx):
        m = CAND_HDR.match(L[hi]['text'])
        end = starts[ci + 1] if ci + 1 < len(starts) else len(L)
        block = L[hi:end]
        comments = L[starts[ci]:hi]
        attrs = {}
        name = m.group(2).strip()
        _add(attrs, 'name', name, L[hi])
        _add(attrs, 'provider_score', m.group(3), L[hi])
        _add(attrs, 'notes', f'Matched list: {m.group(4)}', L[hi])
        # Comments: "Source: … || Offense: … || Category: X | Subcategory: Y || Last updated: … || Profile Notes: …"
        comment_lines = comments
        if not comments:
            start = next((i for i,l in enumerate(block) if re.match(r'^Comments\b.*\bSource:', l['text'])), None)
            if start is not None:
                stop = next((i for i in range(start+1,len(block))
                             if re.match(r'^(?:Match Summary|Reason Listed:|Gender:|Country:|AKAs$|Addresses$|https?://)', block[i]['text'])), len(block))
                comment_lines = block[start:stop]
        if comment_lines:
            ctext = ' '.join(l['text'] for l in comment_lines)
            ctext = re.sub(r'^Comments\s*', '', ctext)
            for part in [p.strip() for p in ctext.split('||')]:
                k, _, v = part.partition(':')
                k = k.strip().lower()
                line = next((l for l in comment_lines if v.strip()[:25] and v.strip()[:25] in l['text']), comment_lines[0])
                if k == 'offense':
                    _add(attrs, 'reason_listed', v, line)
                elif k == 'category':
                    cat, _, sub = v.partition('|')
                    _add(attrs, 'risk_category', cat.strip() + (' — ' + sub.split(':', 1)[-1].strip() if sub else ''), line)
                elif k == 'last updated':
                    _add(attrs, 'source_dates', f'Last updated {v.strip()}', line)
                elif k == 'profile notes':
                    _add(attrs, 'notes', v[:4000], line)
                elif k == 'source':
                    _add(attrs, 'notes', f'Data source: {v.strip()}', line)
        # Comparison table (Input vs Source) on the header's page
        # Never borrow a neighbouring candidate's table on a shared page.
        tpage = L[hi]['page']
        local = tables.get(tpage, [])
        trows = local[0] if len(by_page[tpage]) == len(local) == 1 else []
        if any(r['label'].lower() == 'name' and (r.get('right') or '').strip().casefold() != name.casefold() for r in trows):
            trows = []
        if not trows and local:
            named = [rows for rows in local if any(r['label'].lower() == 'name'
                     and (r.get('right') or '').strip().casefold() == name.casefold() for r in rows)]
            owners = [j for j in by_page[tpage] if CAND_HDR.match(L[j]['text'])[2].strip().casefold() == name.casefold()]
            if len(named) == len(owners) == 1:
                trows = named[0]
        for key, value, line in bridger_fields(block[1:]):
            _add(attrs, key, value, line)
        for r in trows:
            lab = r['label'].lower()
            line = next((l for l in block if r['right'] and r['right'] in l['text']), L[hi])
            if lab == 'name' and r['right']:
                _add(attrs, 'aliases' if r['right'].lower() != name.lower() else 'name', r['right'], line)
            elif lab in ('dob', 'date of birth') and r['right']:
                for v in re.split(r'[;,]', r['right']):
                    _add(attrs, 'dob', v, line)
                if r['left'] and 'dob' not in customer:
                    customer['dob'] = _val(r['left'], line)
            elif lab in ('citizenship', 'nationality') and r['right']:
                _add(attrs, 'nationality', r['right'], line)
            elif lab in ('country', 'address') and r['right']:
                _add(attrs, 'residence', r['right'], line)
        orphan_dates = []
        for l in block[1:]:
            t = l['text']
            kv = re.match(r'^([A-Z][A-Za-z ()#/]{1,30}):\s*(.+)$', t)
            if kv:
                k, v = kv.group(1).strip().lower(), kv.group(2).strip()
                # Side-by-side layouts can merge a field with table text on one line: keep only a value of the right type.
                if k == 'gender':
                    v = v.split()[0]
                elif k == 'entity type':
                    v = v.split()[0] if v.split()[0].lower() in ENTITY_TYPES else v
                elif k in ('source date', 'entity date', 'listed date', 'date listed'):
                    dm = re.match(r'\d{1,2}/\d{1,2}/\d{4}|\d{4}-\d{2}-\d{2}', v)
                    v = dm.group(0) if dm else v
                elif k in ('proprietary uid', 'uid', 'entity id', 'list id', 'number'):
                    v = v.split()[0]
                    if k == 'number':
                        _add(attrs, 'reference_id', v, l)
                        continue
                if k == 'reason listed':
                    _add(attrs, 'reason_listed', v, l)
                elif k == 'gender':
                    _add(attrs, 'gender', v, l)
                elif k in ('country', 'citizenship', 'nationality'):
                    _add(attrs, 'nationality' if k != 'country' else 'residence', v, l)
                elif k in ('date of birth', 'dob'):
                    _add(attrs, 'dob', v, l)
                elif k == 'place of birth':
                    _add(attrs, 'place_of_birth', v, l)
                elif k in ('proprietary uid', 'uid', 'entity id', 'list id'):
                    _add(attrs, 'reference_id', v, l)
                elif k in ('passport', 'national id', 'id number', 'ssn'):
                    _add(attrs, 'id_number', v, l)
                elif k == 'entity type':
                    _add(attrs, 'entity_type', v, l)
                elif k in ('disposition', 'dispostion', 'match status'):
                    _add(attrs, 'provider_classification', v, l)
                elif k in ('source date', 'entity date', 'listed date', 'date listed'):
                    _add(attrs, 'source_dates', f'{kv.group(1)} {v}', l)
                elif k in ('alias', 'aka', 'also known as'):
                    _add(attrs, 'aliases', v, l)
                elif k == 'other information':
                    pass
                continue
            if t.lower() in ENTITY_TYPES:
                _add(attrs, 'entity_type', t, l)
            elif re.fullmatch(r'\d{1,2}/\d{1,2}/\d{4}', t):
                orphan_dates.append((t, l))
            elif re.fullmatch(r'\d{5,}', t):
                _add(attrs, 'reference_id', t, l)
        # "Source Date:" / "Entity Date:" values are printed apart from their labels — keep them as record dates, never DOB.
        for t, l in orphan_dates:
            _add(attrs, 'source_dates', f'Record date {t} (Source/Entity date)', l)
        for u, l in _join_urls(block):
            _add(attrs, 'urls', u, l)
        cls = (attrs.get('provider_classification') or [{}])[0].get('value', 'Not reported')
        cand = _candidate(ci + 1, name, comments + block, attrs, cls, m.group(3))
        cand['provider_claims'] = dict(provider='Bridger Insight XG', score=m.group(3), list=m.group(4).strip(), page=L[hi]['page'],
                                       rows=[dict(label=r['label'], client=r['left'], provider=r['right'], mark='', page=tpage)
                                             for r in trows])
        cands.append(cand)
    if not customer.get('full_name'):
        warnings.append('Customer name not recognised in the Bridger report header — confirm the customer profile manually.')
    return dict(customer=customer, candidates=cands, declared_counts=declared, warnings=warnings)


# ------------------------------------------------------------------------------------------ World-Check
WC_KEYS = {'name': 'name', 'gender': 'gender', 'date of birth': 'dob', 'citizenship': 'nationality', 'nationality': 'nationality',
           'country location': 'residence', 'country location(s)': 'residence', 'place of birth': 'place_of_birth',
           'identification number(s)': 'id_number', 'passport': 'id_number', 'national id': 'id_number'}


def _wc(pages):
    L = _lines(pages)
    customer, attrs, warnings, compare = {}, {}, [], []
    uid_line = next((l for l in L if WC_UID.search(l['text'])), L[0])
    uid = WC_UID.search(uid_line['text'])
    if uid:
        _add(attrs, 'reference_id', uid.group(1), uid_line)
    tpage, trows = _tables(pages, 'Client/Submitted Data')
    claims = dict(provider='World-Check', rows=[], page=tpage)
    for r in trows:
        lab = r['label'].lower()
        key = WC_KEYS.get(lab)
        left = (r.get('left') or '').strip()
        mark = ''
        if left and left[0] in '✓×✗✔':
            mark, left = left[0], left[1:].strip()
        line = next((l for l in L if l['page'] == tpage and l['text'].lower().startswith(lab.split()[0])), dict(page=tpage, line=0, text=r['label']))
        if mark:
            compare.append(f"{r['label']} {'✓' if mark in '✓✔' else '×'}")
            claims['rows'].append(dict(label=r['label'], client=left, provider=r['right'], mark='✓' if mark in '✓✔' else '×', page=tpage))
        if not key:
            continue
        # The right-hand column is World-Check data; the left one is what XM submitted.
        if r['right']:
            for v in re.split(r';', r['right']):
                _add(attrs, key, v, line, 'World-Check comparison table')
        if left:
            if key == 'name':
                customer['full_name'] = _val(left, line)
            elif key == 'dob':
                customer['dob'] = _val(left, line)
            elif key == 'gender':
                customer['gender'] = _val(left, line)
            elif key == 'nationality':
                customer['nationalities'] = _val(left, line)
            elif key == 'residence':
                customer['residence_country'] = _val(left, line)
            elif key == 'place_of_birth':
                if mark or not r['right']:
                    # A one-sided row without a tick is printed in the client column: World-Check has no value to compare.
                    customer['place_of_birth'] = _val(left, line)
            elif key == 'id_number':
                parts = [x.strip() for x in left.split(',')]
                customer.setdefault('id_numbers', []).append(dict(number=parts[0], type=parts[1] if len(parts) > 1 else 'ID',
                                                                 country=parts[2] if len(parts) > 2 else '', page=line['page'], line=line['line'], evidence=line['text']))
    if compare:
        _add(attrs, 'notes', 'World-Check field comparison: ' + ', '.join(compare), dict(page=tpage, line=0, text='CASE AND COMPARISON DATA'))
    # KEY DATA section
    try:
        k0 = next(i for i, l in enumerate(L) if l['text'] == 'KEY DATA')
    except StopIteration:
        # A flattened comparison table includes the customer's values. Never
        # consume the table a second time as the listed person's biography.
        k0 = len(L)
        warnings.append('World-Check KEY DATA was not found. Check the original profile before deciding.')
    sect, last_key = None, None
    stop = {'KEYWORDS', 'BIOGRAPHY', 'REPORTS', 'CONNECTIONS / RELATIONSHIPS', 'SOURCES', 'Legal Notice'}
    for l in L[k0 + 1:]:
        t = l['text']
        if t in stop or t.startswith('Legal Notice'):
            sect = t
            last_key = None
            continue
        if re.match(r'^(WORLD-CHECK UID:|Date Printed|Printed By|Group XM|Name [A-Z])', t) and sect in ('SOURCES', 'Legal Notice', 'CONNECTIONS / RELATIONSHIPS', 'REPORTS'):
            continue
        if sect is None:
            m = re.match(r'^(Name|Category|Special Interest Categories|Gender|Date of Birth|Citizenship|Country Location\(s\)|Place of Birth|City|Region|'
                         r'Entered Date|Updated Date|Dataset|Age|Age As of Date|Update Categorization|Location \d+|Deceased|Position|Aliases?|Low Quality Aliases)\s*(.*)$', t)
            if m:
                last_key, v = m.group(1), m.group(2)
            else:
                v = t if last_key in ('Date of Birth', 'Aliases', 'Alias', 'Low Quality Aliases', 'Citizenship') else None
            if v is None or not last_key:
                continue
            k = last_key
            if k == 'Age' and v.startswith('As of Date'):
                k, v = 'Age As of Date', v[len('As of Date'):].strip()
            if k == 'Age' and re.fullmatch(r'\d{1,3}', v):
                claims['age'] = dict(value=int(v), page=l['page'], line=l['line'])
            elif k == 'Age As of Date' and v:
                claims['age_as_of'] = v
            if k == 'Name':
                _add(attrs, 'name', v, l)
            elif k in ('Aliases', 'Alias', 'Low Quality Aliases'):
                for a in v.split(';'):
                    _add(attrs, 'aliases', a, l)
            elif k == 'Date of Birth':
                _add(attrs, 'dob', v.replace('(Inferred)', ' (approx., inferred by World-Check)'), l)
            elif k == 'Gender':
                _add(attrs, 'gender', v, l)
            elif k == 'Citizenship':
                _add(attrs, 'nationality', v, l)
            elif k == 'Country Location(s)':
                _add(attrs, 'residence', re.sub(r'\s*\([A-Z]{3}\)', '', v), l)
            elif k == 'Place of Birth':
                _add(attrs, 'place_of_birth', v, l)
            elif k == 'Category':
                _add(attrs, 'risk_category', v.replace('_', ' ').title(), l)
            elif k == 'Special Interest Categories':
                _add(attrs, 'reason_listed', v, l)
            elif k in ('Entered Date', 'Updated Date'):
                _add(attrs, 'source_dates', f'{k} {v}', l)
            elif k == 'Position':
                _add(attrs, 'occupation', v, l)
        elif sect == 'BIOGRAPHY' and t not in ('Details', 'BIOGRAPHY'):
            _add(attrs, 'occupation', t.rstrip('.'), l)
        elif sect == 'REPORTS':
            prev = attrs.get('notes', [])
            if prev and prev[-1].get('note') == 'reports':
                prev[-1]['value'] += ' ' + t
            else:
                _add(attrs, 'notes', t, l, 'reports')
        elif sect == 'CONNECTIONS / RELATIONSHIPS' and not t.startswith(('Date ', 'SOURCES')):
            _add(attrs, 'associations', t, l)
    for u, l in _join_urls(L):
        _add(attrs, 'urls', u, l)
    name = (attrs.get('name') or [{}])[0].get('value') or 'World-Check record'
    block = [l for l in L if not l['text'].startswith(('The contents of this record', 'do so;', 'obligation to do', 'to search against', 'without making',
                                                       'the fuller details', 'the record subject', 'be assumed that', 'identified in the database', 'Many persons'))]
    m = next((re.search(r'Match Strength:?\s*(\w+)', l['text']) for l in L if 'Match Strength' in l['text']), None)
    cand = _candidate(1, name, block, attrs, 'Not reported')
    cand['provider_claims'] = claims
    if m:
        cand['warnings'].append(f'World-Check match strength: {m.group(1)}')
    if not customer.get('full_name'):
        warnings.append('The Client/Submitted Data column could not be read — confirm the customer profile manually.')
    return dict(customer=customer, candidates=[cand], declared_counts=[1], warnings=warnings)


# ------------------------------------------------------------------------------------ WorldCompliance
WCO_LABELS = ['Title', 'First Name', 'Last Name', 'Suffix', 'Aliases', 'Nicknames', 'Gender', 'Category', 'Sub Category', 'Level', 'Data Source',
              'Designation', 'Date(s) of Birth', 'Place of Birth', 'Country/Region', 'Primary Country/Region', 'Position', 'National ID', 'Other ID',
              'Passport #', 'Last Updated', 'Entity ID', 'Deceased Date', 'Citizenship', 'Nationality']


def _wco(pages):
    L = _lines(pages)
    attrs, warnings, f = {}, [], {}
    rx = re.compile(r'^(' + '|'.join(re.escape(x) for x in sorted(WCO_LABELS, key=len, reverse=True)) + r')\s+(.+)$')
    sect, prev_key = None, None
    for i, l in enumerate(L):
        t = l['text']
        m = rx.match(t)
        if m and sect is None:
            prev_key = m.group(1)
            f.setdefault(prev_key, (m.group(2), l))
            continue
        if t in ('Additional Information', 'Source Link(s)', 'Family', 'Associated Individuals', 'Related Companies and Organizations',
                 'Reported Addresses', 'Individual Sources', 'Documents', 'Legal Notice', 'Hide', 'Relationships'):
            sect = t
            prev_key = None
            continue
        if sect is None and prev_key == 'Position' and not rx.match(t):
            v, l0 = f['Position']
            f['Position'] = (v + ' ' + t, l0)
            continue
        if sect == 'Additional Information':
            prev = attrs.get('notes', [])
            if prev and prev[-1].get('note') == 'additional':
                prev[-1]['value'] += ' ' + t
            else:
                _add(attrs, 'notes', t, l, 'additional')
        elif sect in ('Family', 'Associated Individuals', 'Related Companies and Organizations') and t.lower() != 'no relationships available':
            _add(attrs, 'associations', f'{sect}: {t}', l)
        elif sect == 'Reported Addresses' and t.lower() not in NA:
            _add(attrs, 'address', t, l)
    g = lambda k: f.get(k, ('', None))
    first, l1 = g('First Name')
    last, l2 = g('Last Name')
    name = ' '.join(x for x in (first, last) if x and x.lower() not in NA) or 'WorldCompliance profile'
    _add(attrs, 'name', name, l1 or L[0])
    pos, _ = g('Position')
    crime = bool(re.search(r'sentenced|convicted|charged|arrested|fined|sanction|indicted|accused', pos or '', re.I))
    for k, key in (('Aliases', 'aliases'), ('Nicknames', 'aliases'), ('Gender', 'gender'), ('Place of Birth', 'place_of_birth'),
                   ('Position', 'reason_listed' if crime else 'occupation'), ('National ID', 'id_number'), ('Other ID', 'id_number'), ('Passport #', 'id_number'),
                   ('Entity ID', 'reference_id'), ('Citizenship', 'nationality'), ('Nationality', 'nationality')):
        v, l = g(k)
        if v and l:
            for part in v.split(';') if key in ('aliases', 'id_number') else [v]:
                _add(attrs, key, part, l)
    v, l = g('Date(s) of Birth')
    if l:
        for part in re.split(r';', v):
            _add(attrs, 'dob', part, l)
    for k in ('Country/Region', 'Primary Country/Region'):
        v, l = g(k)
        if l:
            _add(attrs, 'residence', v, l)
    cat, lc = g('Category')
    sub, _ = g('Sub Category')
    if lc:
        _add(attrs, 'risk_category', cat + (f' — {sub}' if sub and sub.lower() not in NA else ''), lc)
    v, l = g('Last Updated')
    if l:
        _add(attrs, 'source_dates', f'Last updated {v}', l)
    v, l = g('Data Source')
    if l:
        _add(attrs, 'notes', f'Data source: {v}', l)
    for u, l in _join_urls(L):
        if 'metawatch' in u:
            _add(attrs, 'notes', f'WorldCompliance profile page: {u}', l)
        else:
            _add(attrs, 'urls', u, l)
    block = [l for l in L if not re.match(r'^(Search Term|Entity Type:|Single Search|Multiple Search|Keyword Search|Select An Entity Type|Submit|Help Submit|Print|Email|Investigate|Menu|Online Search Tool|Rel \d)', l['text'])]
    declared = [int(m.group(1)) for l in L for m in [re.match(r'^ALL \((\d+)\)$', l['text'])] if m]
    warnings.append('A WorldCompliance profile print-out does not include your customer\'s details — confirm the customer profile in the case.')
    cand = _candidate(1, name, block, attrs)
    cand['provider_claims'] = dict(provider='WorldCompliance', rows=[], page=1)
    return dict(customer={}, candidates=[cand], declared_counts=declared, warnings=warnings)


READERS = {'Bridger Insight XG (LexisNexis)': _bridger, 'World-Check (LSEG)': _wc, 'WorldCompliance (LexisNexis)': _wco}


def parse(pages, enabled=None):
    """Dedicated reader for a recognised provider layout, or None (the general reader is used).
    enabled: names of the readers switched on (None = all). A recognised layout whose reader is off is reported, not read."""
    provider = detect(pages)
    if not provider:
        return None
    if enabled is not None and provider not in enabled:
        return dict(provider=None, switched_off=provider)
    if provider in ('World-Check (LSEG)', 'WorldCompliance (LexisNexis)'):
        # Some exports concatenate individual profile PDFs. Continuation pages
        # can repeat the UID. Separate records only at unambiguous page breaks.
        pattern = WC_UID if provider.startswith('World-Check') else WCO_UID
        groups, current, previous = [], [], None
        for page in pages:
            ids = set(pattern.findall(page.get('text') or ''))
            if len(ids) > 1:
                return dict(provider=provider, candidates=[], customer={}, declared_counts=[],
                            warnings=[f"Multiple profile IDs on page {page['page']}. Upload separate reports to avoid combining identities."])
            uid = next(iter(ids), None)
            if uid and previous and uid != previous:
                groups.append(current)
                current = []
            current.append(page)
            previous = uid or previous
        groups.append(current)
        if len(groups) > 1:
            parts = [READERS[provider](g) for g in groups]
            warnings = list(dict.fromkeys(w for part in parts for w in part['warnings']))
            warnings.append('Multiple provider profiles detected. Check the page boundaries and submitted customer for each record.')
            same = all(customer_profile(p['customer']) == customer_profile(parts[0]['customer']) for p in parts)
            if not same:
                warnings.append('Submitted customer details differ between profiles. Check whether these reports belong in the same case.')
            return dict(provider=provider, candidates=[c for part in parts for c in part['candidates']],
                        customer=parts[0]['customer'] if same else {}, declared_counts=[], warnings=warnings)
    r = READERS[provider](pages)
    r['provider'] = provider
    return r


def customer_profile(customer):
    """Convert a provider's submitted-customer block into case-profile fields (values only)."""
    p = {}
    for k in ('full_name', 'dob', 'gender', 'nationalities', 'residence_country', 'place_of_birth', 'customer_ref'):
        if customer.get(k):
            p[k] = customer[k]['value']
    if customer.get('id_numbers'):
        p['id_numbers'] = [dict(type=x.get('type', 'ID'), number=x['number']) for x in customer['id_numbers']]
    if p:
        p['subject_type'] = 'individual'
    return p
