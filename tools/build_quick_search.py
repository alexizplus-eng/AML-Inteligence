"""Build AML_Quick_Search.html (standalone, double-click) and backend/aml_intel/data/registries.json from the checked source data.

    python tools/build_quick_search.py        # needs: pip install pycountry (build time only)
The country list is ISO 3166-1 (pycountry). Registry addresses come only from tools/quick_search/registries_source.py, where each
has its source and status; countries without a checked address get none (the page offers a search link instead).
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools' / 'quick_search'))
sys.path.insert(0, str(ROOT / 'backend'))
import pycountry  # noqa: E402
import registries_source as src  # noqa: E402
from aml_intel import config  # noqa: E402

EU_EEA = set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO'.split())
AKA = {'VG': 'BVI British Virgin Islands', 'KY': 'Cayman', 'GB': 'UK United Kingdom Britain England Scotland Wales', 'US': 'USA America',
       'AE': 'UAE Emirates Dubai Abu Dhabi', 'MH': 'Marshall', 'KR': 'South Korea', 'KP': 'North Korea', 'RU': 'Russia', 'IR': 'Iran',
       'SY': 'Syria', 'VE': 'Venezuela', 'BO': 'Bolivia', 'TZ': 'Tanzania', 'MD': 'Moldova', 'CZ': 'Czechia', 'TW': 'Taiwan', 'VN': 'Vietnam',
       'LA': 'Laos', 'GR': 'Greece Hellas'}


def countries():
    out = []
    for c in pycountry.countries:
        name = getattr(c, 'common_name', None) or c.name
        reg = src.REGISTRIES.get(c.alpha_2)
        out.append(dict(code=c.alpha_2, name=name, search_name=name, aka=' '.join(filter(None, [getattr(c, 'official_name', ''), c.alpha_3, AKA.get(c.alpha_2, '')])),
                        langs=src.LANG_OF.get(c.alpha_2, []), eu=c.alpha_2 in EU_EEA,
                        registry=dict(name=reg[0], url=reg[1], status=reg[2], source=reg[3], notes=reg[4], search_url=reg[5]) if reg else None))
    for code, (state, name, url, status, source, notes) in src.US_STATES.items():
        out.append(dict(code=code, name=f'United States — {state}', search_name=state, aka=f'US USA {state}', langs=[], eu=False,
                        registry=dict(name=name, url=url, status=status, source=source, notes=notes, search_url=None)))
    return sorted(out, key=lambda x: x['name'].lower())


def main():
    cs = countries()
    for c in cs:
        r = c['registry']
        if r:
            assert r['url'].startswith(('https://', 'http://')) and r['status'] in ('verified', 'to_verify') and r['source'], c['code']
    directory = dict(checked=src.CHECKED, note='Registry directory for AML Intelligence. status: verified / to_verify / not_verified. Addresses are never guessed: '
                     'not_verified jurisdictions have no address. API, fee and UBO-register details are completed in Stage 3.',
                     jurisdictions=[dict(code=c['code'], name=c['name'], languages=c['langs'] or ['en'], eu_eea=c['eu'],
                                         registry_name=(c['registry'] or {}).get('name'), official_url=(c['registry'] or {}).get('url'),
                                         search_url_pattern=(c['registry'] or {}).get('search_url'),
                                         status=(c['registry'] or {}).get('status', 'not_verified'), source=(c['registry'] or {}).get('source'),
                                         notes=(c['registry'] or {}).get('notes'), last_verified=src.CHECKED if c['registry'] else None,
                                         api='to verify', free_or_paid='to verify', ubo_register='to verify') for c in cs])
    out = ROOT / 'backend' / 'aml_intel' / 'data' / 'registries.json'
    out.write_text(json.dumps(directory, ensure_ascii=False, indent=1), encoding='utf-8')
    data = dict(checked=src.CHECKED, countries=cs, keywords=src.KEYWORDS, lang_names=src.LANG_NAMES)
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    html = (ROOT / 'tools' / 'quick_search' / 'template.html').read_text(encoding='utf-8')
    html = html.replace('/*__DATA__*/null', payload).replace('__VERSION__', config.VERSION).replace('__CHECKED__', src.CHECKED)
    assert '__DATA__' not in html and not re.search(r'<(script|link|img|iframe)[^>]+(src|href)=["\']https?://', html, re.I)
    (ROOT / 'AML_Quick_Search.html').write_text(html, encoding='utf-8')
    # The same page, served inside the application (menu: Quick Search). Same file; it detects the frame and reports opened searches to the audit trail.
    (ROOT / 'backend' / 'aml_intel' / 'data' / 'quick_search.html').write_text(html, encoding='utf-8')
    verified = sum(1 for c in cs if c['registry'] and c['registry']['status'] == 'verified')
    print(f'{len(cs)} jurisdictions · {verified} registries verified · {sum(1 for c in cs if c["registry"]) - verified} to verify · '
          f'AML_Quick_Search.html {len(html) // 1024} KB · registries.json and the in-app copy written')


if __name__ == '__main__':
    main()
