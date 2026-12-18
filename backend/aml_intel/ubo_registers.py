"""Public company registers for the UBO Check — official APIs only.

* UK Companies House — "persons with significant control" (PSC) register through the official Public Data API
  (free; needs your own API key, kept on the server). Corporate owners registered in the UK are followed layer by layer.
* GLEIF — Level 2 "who owns whom" data: direct and ultimate ACCOUNTING-CONSOLIDATION parents of an LEI (free, no key).
  This is not beneficial-ownership data and is labelled as such.
* Every other jurisdiction: no free official API is connected. The check shows a one-click "Manual search" link to the
  official registry (from data/registries.json, where the address has been verified) and the register side stays INCOMPLETE.

Only the company number / LEI is sent — never a person's details. Certificate verification stays on; redirects are refused;
responses are size-limited; only the listed hosts are contacted.
"""
import base64
import json
import re
import socket
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

CH_API = 'https://api.company-information.service.gov.uk'
CH_WEB = 'https://find-and-update.company-information.service.gov.uk'
GLEIF_API = 'https://api.gleif.org/api/v1'
HOSTS = {'api.company-information.service.gov.uk', 'api.gleif.org'}
MAX_BYTES = 2_000_000
MAX_DEPTH = 4            # layers followed below the company being checked
MAX_COMPANIES = 25       # register requests per check (stays well inside the Companies House rate limit)
UK_PLACES = ('united kingdom', 'england', 'wales', 'scotland', 'northern ireland', 'companies house', 'great britain', 'uk', 'gb')
SOURCE_CH, SOURCE_GLEIF, SOURCE_MANUAL, SOURCE_DEMO = 'Companies House (UK PSC register)', 'GLEIF parent companies', 'Manual registry search', 'SIMULATED register (demo)'


def now():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


class RegisterError(Exception):
    pass


def http_json(url, headers=None):
    """GET a JSON document from an approved register host. Returns (status_code, data or None). 404 → (404, None)."""
    host = urlsplit(url).hostname
    if urlsplit(url).scheme != 'https' or host not in HOSTS:
        raise RegisterError(f'Host not approved: {host}')
    req = Request(url, headers={'Accept': 'application/json', 'User-Agent': 'AML-Intelligence (UBO check)', **(headers or {})})
    try:
        with build_opener(_NoRedirect()).open(req, timeout=30) as r:
            raw = r.read(MAX_BYTES + 1)
            code = r.status
    except HTTPError as e:
        if e.code == 404:
            return 404, None
        if e.code == 401:
            raise RegisterError('HTTP 401 — the API key was refused (check it in API Management).') from None
        if e.code == 429:
            raise RegisterError('HTTP 429 — rate limited by the register; try again in a few minutes.') from None
        raise RegisterError(f'HTTP {e.code} — register unavailable or redirect refused.') from None
    except (URLError, TimeoutError, socket.timeout) as e:
        raise RegisterError('Network failure: ' + str(getattr(e, 'reason', e))[:200]) from None
    if len(raw) > MAX_BYTES:
        raise RegisterError('Response exceeded size limit.')
    try:
        return code, json.loads(raw)
    except ValueError:
        raise RegisterError('The register did not return JSON.') from None


# ------------------------------------------------------------------ Companies House
def ch_number(value):
    """Normalise a UK company number: letters prefix kept (SC, NI, OC…), digits zero-padded to 8 characters."""
    v = re.sub(r'\s', '', str(value or '')).upper()
    m = re.fullmatch(r'([A-Z]{0,2})(\d{1,8})', v)
    if not m:
        return None
    prefix, digits = m.groups()
    return prefix + digits.zfill(8 - len(prefix))


def band(natures):
    """Ownership range in percent from Companies House natures of control (registers record bands, not exact figures)."""
    lo = hi = None
    for n in natures or []:
        m = re.search(r'(ownership-of-shares|voting-rights|right-to-share-surplus-assets)-(\d+)-to-(\d+)-percent', n)
        if m and m.group(1) != 'voting-rights':
            a, b = int(m.group(2)), int(m.group(3))
            lo, hi = max(lo or 0, a), max(hi or 0, b)
        elif re.search(r'(ownership-of-shares|right-to-share-surplus-assets)-more-than-25-percent', n):
            lo, hi = max(lo or 0, 25), 100
    return [float(lo), float(hi)] if lo is not None else None


def voting_band(natures):
    for n in natures or []:
        m = re.search(r'voting-rights-(\d+)-to-(\d+)-percent', n)
        if m:
            return [float(m.group(1)), float(m.group(2))]
        if re.search(r'voting-rights-more-than-25-percent', n):
            return [25.0, 100.0]
    return None


def control_text(natures):
    """Readable natures of control (the register's own codes, made legible)."""
    out = []
    for n in natures or []:
        t = n.replace('-', ' ')
        t = re.sub(r'(\d+) to (\d+) percent', r'\1–\2%', t)
        out.append(t[:1].upper() + t[1:])
    return out


def _uk(identification):
    place = ' '.join(str(identification.get(k) or '') for k in ('country_registered', 'place_registered', 'legal_authority')).lower()
    return any(re.search(r'\b' + re.escape(p) + r'\b', place) for p in UK_PLACES)


def companies_house(number, key, http=None, max_depth=MAX_DEPTH):
    """Return dict(status, message, company, owners, statements, requests, retrieved_at, url)."""
    http = http or http_json
    num = ch_number(number)
    if not num:
        return dict(status='Not checked', message='Enter the UK company number (e.g. 01234567 or SC123456).', owners=[], statements=[])
    if not key:
        return dict(status='Not configured', message='Companies House API key not set (free — API Management → Company registers).',
                    owners=[], statements=[], url=f'{CH_WEB}/company/{num}/persons-with-significant-control')
    auth = {'Authorization': 'Basic ' + base64.b64encode((key + ':').encode()).decode()}
    owners, statements, seen, requests = [], [], set(), [0]
    root = {}

    def get(path):
        if requests[0] >= MAX_COMPANIES * 3:
            raise RegisterError('Request limit for one check reached — remaining layers not followed.')
        requests[0] += 1
        return http(CH_API + path, auth)

    def walk(cnum, parent, depth):
        if cnum in seen:
            return
        seen.add(cnum)
        code, prof = get(f'/company/{quote(cnum)}')
        if code == 404:
            if parent is None:
                raise RegisterError(f'Company {cnum} was not found at Companies House.')
            return
        if parent is None:
            root.update(name=prof.get('company_name'), number=cnum, status=prof.get('company_status'), type=prof.get('type'),
                        jurisdiction=prof.get('jurisdiction'), url=f'{CH_WEB}/company/{cnum}')
        _, psc = get(f'/company/{quote(cnum)}/persons-with-significant-control?items_per_page=100')
        _, st = get(f'/company/{quote(cnum)}/persons-with-significant-control-statements?items_per_page=100')
        for s in (st or {}).get('items', []):
            if not s.get('ceased_on'):
                statements.append(dict(company=cnum, statement=(s.get('statement') or '').replace('-', ' '), notified_on=s.get('notified_on')))
        for it in (psc or {}).get('items', []):
            if it.get('ceased_on'):
                continue                                        # ceased owners are history, not current ownership
            kind = it.get('kind') or ''
            natures = it.get('natures_of_control') or []
            ident = it.get('identification') or {}
            psc_id = (it.get('links', {}).get('self') or '').rstrip('/').rsplit('/', 1)[-1] or f'{cnum}-{len(owners)}'
            dob = it.get('date_of_birth') or {}
            company = kind.startswith(('corporate-entity', 'legal-person'))
            secure = kind.startswith('super-secure')
            o = dict(rid=f'ch:{cnum}:{psc_id}', kind='company' if company else 'person', name=it.get('name') or ('Protected person (details withheld by the register)' if secure else ''),
                     dob=f"{dob['year']:04d}-{dob['month']:02d}" if dob.get('year') and dob.get('month') else None,
                     nationality=it.get('nationality'), residence=it.get('country_of_residence'),
                     share=band(natures), votes=voting_band(natures), control=control_text(natures), natures=natures,
                     registration_number=ident.get('registration_number'), jurisdiction=ident.get('country_registered') or ident.get('place_registered'),
                     legal_form=ident.get('legal_form'), notified_on=it.get('notified_on'), parent=parent, held_in=cnum, depth=depth,
                     source=SOURCE_CH, url=f'{CH_WEB}/company/{cnum}/persons-with-significant-control', retrieved_at=now(), withheld=secure,
                     layer_note=None)
            owners.append(o)
            if company:
                sub = ch_number(ident.get('registration_number')) if _uk(ident) else None
                if not sub:
                    o['layer_note'] = 'Registered outside the UK (or no UK number given): its owners cannot be read from Companies House — use the manual registry search.'
                elif depth >= max_depth:
                    o['layer_note'] = f'Not followed: more than {max_depth} layers.'
                else:
                    walk(sub, o['rid'], depth + 1)
    try:
        walk(num, None, 0)
    except RegisterError as e:
        return dict(status='Failed', message=str(e), owners=owners, statements=statements, company=root or None, requests=requests[0],
                    retrieved_at=now(), url=f'{CH_WEB}/company/{num}/persons-with-significant-control')
    return dict(status='Completed', message=f'{len(owners)} current person(s) with significant control across {len(seen)} company record(s); '
                f'{len(statements)} register statement(s).', company=root, owners=owners, statements=statements, requests=requests[0],
                retrieved_at=now(), url=f'{CH_WEB}/company/{num}/persons-with-significant-control')


# ------------------------------------------------------------------ GLEIF
def gleif_parents(lei, http=None):
    http = http or http_json
    lei = re.sub(r'\s', '', str(lei or '')).upper()
    if not re.fullmatch(r'[A-Z0-9]{20}', lei):
        return dict(status='Not checked', message='No LEI entered (20 characters).', owners=[])
    owners, notes = [], []
    try:
        for level in ('direct', 'ultimate'):
            code, data = http(f'{GLEIF_API}/lei-records/{lei}/{level}-parent')
            if code == 200 and data and data.get('data'):
                a = data['data'].get('attributes', {})
                ent = a.get('entity', {})
                plei = data['data'].get('id') or a.get('lei')
                if level == 'ultimate' and any(o['registration_number'] == plei for o in owners):
                    notes.append('The ultimate parent is the same as the direct parent.')
                    continue
                owners.append(dict(rid=f'gleif:{level}:{plei}', kind='company', name=(ent.get('legalName') or {}).get('name'), registration_number=plei,
                                   jurisdiction=ent.get('jurisdiction'), share=None, votes=None,
                                   control=[f'{level.title()} accounting-consolidation parent (GLEIF) — not a beneficial-ownership record'],
                                   parent=owners[0]['rid'] if level == 'ultimate' and owners else None, held_in=lei,
                                   depth=1 if level == 'ultimate' and owners else 0,
                                   source=SOURCE_GLEIF, url=f'https://search.gleif.org/#/record/{plei}', retrieved_at=now(), layer_note=None))
            else:
                c2, ex = http(f'{GLEIF_API}/lei-records/{lei}/{level}-parent-reporting-exception')
                reason = ((ex or {}).get('data') or {}).get('attributes', {}).get('reason') if c2 == 200 else None
                notes.append(f'{level.title()} parent not reported' + (f' — reporting exception: {reason.replace("_", " ").lower()}' if reason else '') + '.')
    except RegisterError as e:
        return dict(status='Failed', message=str(e), owners=owners, retrieved_at=now(), url=f'https://search.gleif.org/#/record/{lei}')
    return dict(status='Completed', message=' '.join(notes) or f'{len(owners)} parent record(s).', owners=owners, retrieved_at=now(),
                url=f'https://search.gleif.org/#/record/{lei}')


# ------------------------------------------------------------------ manual registry link
def manual_registry(jurisdiction, company_name, number=None):
    """Official registry for the jurisdiction from registries.json (verified addresses only; never guessed)."""
    data = json.loads((Path(__file__).resolve().parent / 'data' / 'registries.json').read_text(encoding='utf-8'))
    code = str(jurisdiction or '').upper()
    j = next((x for x in data['jurisdictions'] if x['code'] == code), None)
    if not j:
        return dict(status='Not checked', message='Choose the country of registration to get the official registry link.', links=[])
    q = quote(str(number or company_name or ''))
    links = []
    if j.get('official_url') and j.get('status') in ('verified', 'to_verify'):
        url = j['search_url_pattern'].replace('{q}', q) if j.get('search_url_pattern') else j['official_url']
        links.append(dict(label=f"Manual search — {j['registry_name']}", url=url, status=j['status'], source=j.get('source')))
        msg = ('No free official API is connected for this registry: open it, find the owners and enter them as found on the register.'
               + (' The registry address is marked “to verify”.' if j['status'] == 'to_verify' else ''))
    else:
        msg = f"No verified registry address for {j['name']} yet — search for the official registry yourself."
        links.append(dict(label=f"Manual search — official company registry of {j['name']}",
                          url='https://www.google.com/search?q=' + quote(f'official company registry {j["name"]}'), status='not_verified', source=None))
    links.append(dict(label='Manual search — OpenCorporates', url=f'https://opencorporates.com/companies?q={quote(str(company_name or ""))}', status='website', source=None))
    return dict(status='Manual search', message=msg, links=links, country=j['name'])


# ------------------------------------------------------------------ find a company by its name only
def _rank(query, name):
    from .identity import names
    try:
        return names.similarity(query, name or '', corporate=True)
    except Exception:
        return 0.0


def find_company(name, ch_key, http=None, limit=10):
    """Search the registers by company name only. Returns dict(results=[...], sources={source: status/message}).

    * Companies House company search (UK companies; needs the free key).
    * GLEIF LEI index (companies worldwide that hold an LEI; no key) — gives country, local registration number and LEI.
    Only the company name typed by the analyst is sent.
    """
    http = http or http_json
    q = ' '.join(str(name or '').split())[:160]
    if len(q) < 2:
        raise RegisterError('Type at least 2 characters of the company name.')
    results, sources = [], {}
    if ch_key:
        auth = {'Authorization': 'Basic ' + base64.b64encode((ch_key + ':').encode()).decode()}
        try:
            _, data = http(f'{CH_API}/search/companies?q={quote(q)}&items_per_page=20', auth)
            items = (data or {}).get('items', [])
            for it in items:
                num = it.get('company_number')
                results.append(dict(source=SOURCE_CH.split(' (')[0], name=it.get('title'), registration_number=num, jurisdiction='GB',
                                    status=it.get('company_status'), address=it.get('address_snippet'), created=it.get('date_of_creation'),
                                    lei=None, url=f'{CH_WEB}/company/{num}' if num else None))
            sources['Companies House'] = dict(status='Completed', message=f'{len(items)} result(s).')
        except RegisterError as e:
            sources['Companies House'] = dict(status='Failed', message=str(e))
    else:
        sources['Companies House'] = dict(status='Not configured', message='UK companies: add the free Companies House key (API Management → Company registers).')
    try:
        _, data = http(f'{GLEIF_API}/lei-records?filter[fulltext]={quote(q)}&page[size]=20')
        items = (data or {}).get('data', [])
        for it in items:
            a = it.get('attributes', {})
            ent = a.get('entity', {})
            juris = (ent.get('jurisdiction') or (ent.get('legalAddress') or {}).get('country') or '').upper()
            addr = ent.get('legalAddress') or {}
            results.append(dict(source='GLEIF (LEI index)', name=(ent.get('legalName') or {}).get('name'), registration_number=ent.get('registeredAs'),
                                jurisdiction=juris if '-' in juris and juris.startswith('US-') else juris[:2] or None, status=ent.get('status'),
                                address=', '.join(x for x in [*(addr.get('addressLines') or [])[:1], addr.get('city'), addr.get('country')] if x),
                                created=(ent.get('creationDate') or '')[:10] or None, lei=it.get('id') or a.get('lei'),
                                url=f"https://search.gleif.org/#/record/{it.get('id') or a.get('lei')}"))
        sources['GLEIF (LEI index)'] = dict(status='Completed', message=f'{len(items)} result(s). Only companies that hold an LEI are listed.')
    except RegisterError as e:
        sources['GLEIF (LEI index)'] = dict(status='Failed', message=str(e))
    for r in results:
        r['similarity'] = round(_rank(q, r['name']), 3)
    results.sort(key=lambda r: (-r['similarity'], r['source'] != 'Companies House', (r['status'] or '').lower() not in ('active', 'issued')))
    return dict(query=q, results=results[:limit * 2], sources=sources, retrieved_at=now())
