"""Official aggregated sources for regulators whose own websites refuse automated reading.

* IOSCO I-SCAN — warnings that regulators submit to IOSCO. iosco.org's robots.txt disallows the filtered listing
  (/i-scan/?…) and the CSV export but allows each warning page (/i-scan/?id=…) and publishes an I-SCAN sitemap, so only
  the sitemap and individual warning pages are read.
* ESMA Registers — the documented machine-to-machine Solr interface (registers.esma.europa.eu/publication/helpApp):
  core esma_registers_sanctions (fields sn_*) and core esma_registers_upreg (fields ae_*).

All text is untrusted data: it is parsed, never executed, and nothing here infers a deadline.
"""
import html as htmlmod
import json
import re

ISCAN_HOST = 'www.iosco.org'
ISCAN_WARNING = re.compile(r'^https://www\.iosco\.org/i-scan/\?id=(\d+)$')

# National Competent Authority label shown on I-SCAN → our authority key.
ISCAN_LABELS = {
    'cysec': r'^Cyprus\b.*Securities\s+(and|&)\s+Exchange\s+Commission',
    'bvi_fsc': r'^British Virgin Islands\b.*Financial\s+Services\s+Commission',
    'fsc_belize': r'^Belize\b.*Financial\s+Services\s+Commission',
    'fsc_mauritius': r'^Mauritius\b.*Financial\s+Services\s+Commission',
    'fsa_seychelles': r'^Seychelles\b.*Financial\s+Services\s+Authority',
    'cma_kenya': r'^Kenya\b.*Capital\s+Markets\s+Authority',
    'fsca': r'^South Africa\b.*Financial\s+Sector\s+Conduct\s+Authority',
}

ISCAN_FIELDS = {
    'warning id': 'warning_id', 'national competent authority (nca)': 'nca', 'date published at nca': 'nca_date',
    'date published at iosco': 'iosco_date', 'last updated': 'last_updated', 'nca url': 'nca_url', 'commercial name': 'commercial_name',
    'corporate name': 'corporate_name', 'url': 'website', 'email': 'email', 'category': 'category', 'product': 'product',
    'additional information': 'additional_information', 'address': 'address', 'phone': 'phone',
}
WITHDRAWN = re.compile(r'could not be found;?\s*it may have been withdrawn', re.I)
ISO = re.compile(r'(?<!\d)(\d{4}-\d{2}-\d{2})(?!\d)')


def _clean(fragment):
    t = re.sub(r'<br\s*/?>', '\n', fragment or '', flags=re.I)
    t = re.sub(r'<[^>]+>', ' ', t)
    t = htmlmod.unescape(t)
    return '\n'.join(re.sub(r'[ \t\xa0]+', ' ', l).strip() for l in t.splitlines()).strip()


def sitemap(text):
    """Return ('index', [child sitemap URLs]) or ('urls', {warning_id: lastmod or None}). Regex only — no XML entities."""
    if re.search(r'<sitemapindex\b', text or '', re.I):
        kids = [htmlmod.unescape(m).strip() for m in re.findall(r'<loc>\s*([^<]+?)\s*</loc>', text, re.I)]
        return 'index', [k for k in kids if k.startswith(f'https://{ISCAN_HOST}/')]
    out = {}
    for block in re.findall(r'<url\b[^>]*>(.*?)</url>', text or '', re.I | re.S):
        loc = re.search(r'<loc>\s*([^<]+?)\s*</loc>', block, re.I)
        if not loc:
            continue
        m = ISCAN_WARNING.match(htmlmod.unescape(loc.group(1)).strip())
        if m:
            lm = re.search(r'<lastmod>\s*([^<]+?)\s*</lastmod>', block, re.I)
            d = ISO.search(lm.group(1)) if lm else None
            out[int(m.group(1))] = d.group(1) if d else None
    if not out and not re.search(r'<urlset\b', text or '', re.I):
        raise ValueError('The I-SCAN sitemap was not recognised (no <urlset> or <sitemapindex>)')
    return 'urls', out


def parse_iscan_warning(html, url):
    """Fields of one I-SCAN warning page, or None if the page says the warning was withdrawn."""
    if WITHDRAWN.search(_clean(html)[:5000] if html else ''):
        return None
    fields = {}
    cells = [_clean(c) for c in re.findall(r'<t[hd]\b[^>]*>(.*?)</t[hd]>', html or '', re.I | re.S)]
    for i, c in enumerate(cells[:-1]):
        key = ISCAN_FIELDS.get(c.rstrip(':').strip().lower())
        if key and c.strip().endswith(':') and key not in fields:
            fields[key] = cells[i + 1].strip()
    if not fields.get('nca'):          # fallback: "Label:" and value on following lines of the visible text
        lines = [l for l in _clean(re.sub(r'(?is)<(script|style)\b.*?</\1>', ' ', html or '')).splitlines() if l.strip()]
        for i, l in enumerate(lines):
            m = re.match(r'^([A-Za-z ()]+):\s*(.*)$', l)
            if m and m.group(1).strip().lower() in ISCAN_FIELDS:
                key = ISCAN_FIELDS[m.group(1).strip().lower()]
                val = m.group(2).strip() or (lines[i + 1].strip() if i + 1 < len(lines) else '')
                fields.setdefault(key, val)
    if not fields.get('nca'):
        raise ValueError(f'I-SCAN warning page layout not recognised ({url})')
    for k in ('nca_date', 'iosco_date', 'last_updated'):
        m = ISO.search(fields.get(k) or '')
        fields[k] = m.group(1) if m else None
    if not re.match(r'^https?://', fields.get('nca_url') or ''):
        fields['nca_url'] = None
    title = re.search(r'<title>(.*?)</title>', html or '', re.I | re.S)
    fields['page_title'] = _clean(title.group(1)) if title else ''
    m = ISCAN_WARNING.match(url)
    fields['warning_id'] = fields.get('warning_id') or (m.group(1) if m else '')
    return fields


def iscan_authority(nca):
    for key, rx in ISCAN_LABELS.items():
        if re.search(rx, nca or '', re.I):
            return key
    return None


def iscan_item(w, url, short):
    name = w.get('commercial_name') or w.get('corporate_name') or w.get('website') or f'warning {w["warning_id"]}'
    lines = [f'{label}: {w[k]}' for k, label in (
        ('nca', 'Issued by'), ('nca_date', 'Date published by the regulator'), ('iosco_date', 'Date published on I-SCAN'),
        ('last_updated', 'Last updated'), ('commercial_name', 'Commercial name'), ('corporate_name', 'Corporate name'),
        ('website', 'Website'), ('email', 'Email'), ('address', 'Address'), ('phone', 'Phone'), ('category', 'Category'),
        ('product', 'Product'), ('additional_information', 'Additional information')) if w.get(k)]
    lines.append('Source: IOSCO I-SCAN (International Securities & Commodities Alerts Network). The alert data is provided by the '
                 'issuing regulator, which remains responsible for it.')
    links = [dict(text='Regulator’s own notice', url=w['nca_url'])] if w.get('nca_url') else []
    links.append(dict(text='I-SCAN warning', url=url))
    it = dict(external_id=f'iscan:{w["warning_id"]}', url=w.get('nca_url') or url, title=f'Warning: {name[:180]} ({short})',
              published=w.get('nca_date') or w.get('iosco_date'))
    return it, dict(blocks=[dict(location='I-SCAN warning', text='\n'.join(lines))], document=url, kind='html', links=links)


# ---------------------------------------------------------------------------------------------------------------- ESMA
ESMA_HOME = 'https://registers.esma.europa.eu/'
ESMA_SANCTION_SEARCH = 'https://registers.esma.europa.eu/publication/searchSanction'
CY_RX = re.compile(r'\b(Cyprus|CySEC|CY)\b', re.I)

# Query candidates are tried in order; the first that returns Cyprus records is used. Field names are the documented
# ones; the stored value format (e.g. "CY" or "Cyprus") is not documented, hence the alternatives and the client filter.
ESMA_QUERIES = {
    'sanctions': [dict(q='sn_countryName:Cyprus', sort='sn_date desc', rows='200'),
                  dict(q='sn_ncaCodeFullName:Cyprus', sort='sn_date desc', rows='200'),
                  dict(q='sn_countryName:Cyprus', rows='500'),
                  dict(q='sn_ncaCodeFullName:Cyprus', rows='500'),
                  dict(q='*:*', sort='sn_date desc', rows='1000')],
    'upreg': [dict(q='ae_homeMemberState:CY AND ae_authorisationWithdrawalEndDate:[* TO *]', sort='ae_authorisationWithdrawalEndDate desc', rows='300'),
              dict(q='ae_homeMemberState:CY AND ae_authorisationWithdrawalEndDate:[* TO *]', rows='500'),
              dict(q='ae_competentAuthority:CySEC AND ae_authorisationWithdrawalEndDate:[* TO *]', rows='500'),
              dict(q='ae_homeMemberState:Cyprus AND ae_authorisationWithdrawalEndDate:[* TO *]', rows='500')],
}


def solr_docs(text):
    try:
        data = json.loads(text)
        docs = data['response']['docs']
    except (ValueError, KeyError, TypeError) as e:
        raise ValueError('The ESMA register did not return the documented JSON response') from e
    return [d for d in docs if isinstance(d, dict)]


def _v(d, k):
    v = d.get(k)
    if isinstance(v, list):
        v = next((x for x in v if x not in (None, '')), None)
    return str(v).strip() if v not in (None, '') else ''


def _date(d, k):
    m = ISO.search(_v(d, k))
    return m.group(1) if m else None


def esma_is_cysec(core, d):
    if core == 'sanctions':
        full = _v(d, 'sn_ncaCodeFullName')
        if full and not re.search(r'Securities\s+and\s+Exchange|CySEC', full, re.I):
            return False            # e.g. another Cypriot authority
        return bool(CY_RX.search(' '.join(_v(d, k) for k in ('sn_ncaCodeFullName', 'sn_countryName', 'sn_authorityKey', 'sn_sanctioningNCACode'))))
    return bool(CY_RX.search(' '.join(_v(d, k) for k in ('ae_homeMemberState', 'ae_competentAuthority')))) and bool(_date(d, 'ae_authorisationWithdrawalEndDate'))


def esma_item(core, d):
    if core == 'sanctions':
        entity = _v(d, 'sn_entityName') or _v(d, 'sn_otherEntityName') or 'unnamed entity'
        nature = _v(d, 'sn_natureFullName') or _v(d, 'sn_nature')
        sid = _v(d, 'sn_sanctionEsmaID') or f'{entity}|{_v(d, "sn_date")}'
        lines = [f'{label}: {val}' for label, val in (
            ('Sanctioning authority', _v(d, 'sn_ncaCodeFullName')), ('Country', _v(d, 'sn_countryName')), ('Sanctioned entity', entity),
            ('Entity LEI', _v(d, 'sn_entityLEI')), ('Nature of the sanction', nature), ('Legal framework', _v(d, 'sn_sanctionLegalFrameworkName') or _v(d, 'sn_legalFramework')),
            ('Sanction date', _date(d, 'sn_date')), ('Expiry date (as stated in the register)', _date(d, 'sn_expirationDate')),
            ('ESMA sanction ID', _v(d, 'sn_sanctionEsmaID')), ('Last modified in the register', _date(d, 'sn_modificationDate'))) if val]
        text = '\n'.join(lines)
        body = [x for x in (_v(d, 'sn_text'), _v(d, 'sn_translatedText')) if x]
        lines.append('Source: ESMA sanctions register (data reported by the national competent authority).')
        it = dict(external_id=f'esma-sanction:{sid}', url=ESMA_SANCTION_SEARCH, published=_date(d, 'sn_date'),
                  title=f'{entity[:150]}{": " + nature[:80] if nature else " — sanction"} (ESMA sanctions register)', reference=_v(d, 'sn_sanctionEsmaID') or None)
        blocks = [dict(location='ESMA register record', text='\n'.join(lines))] + [dict(location='Sanction text', text=b[:8000]) for b in body]
        return it, dict(blocks=blocks, document=ESMA_SANCTION_SEARCH, kind='html', links=[dict(text='ESMA sanctions register search', url=ESMA_SANCTION_SEARCH)]), text
    name = _v(d, 'ae_entityName') or 'unnamed entity'
    wd = _date(d, 'ae_authorisationWithdrawalEndDate')
    key = _v(d, 'ae_lei') or _v(d, 'ae_micLeiEsmaId') or name
    lines = [f'{label}: {val}' for label, val in (
        ('Entity', name), ('Entity type', _v(d, 'ae_entityTypeLabel') or _v(d, 'ae_entityTypeCode')), ('Competent authority', _v(d, 'ae_competentAuthority')),
        ('Home Member State', _v(d, 'ae_homeMemberState')), ('Status', _v(d, 'ae_status')), ('LEI', _v(d, 'ae_lei')),
        ('Authorisation / notification date', _date(d, 'ae_authorisationNotificationDate')), ('Withdrawal date (as stated in the register)', wd),
        ('Last updated in the register', _date(d, 'ae_lastUpdate'))) if val]
    lines.append('Source: ESMA register of investment firms (data reported by the national competent authority).')
    it = dict(external_id=f'esma-withdrawal:{key}:{wd}', url=ESMA_HOME, published=wd, title=f'Authorisation withdrawn: {name[:160]} (ESMA register)')
    return it, dict(blocks=[dict(location='ESMA register record', text='\n'.join(lines))], document=ESMA_HOME, kind='html',
                    links=[dict(text='ESMA registers', url='https://registers.esma.europa.eu/')]), '\n'.join(lines)
