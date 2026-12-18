"""Small field helpers shared by the official sanctions-list parsers (ported from v0.30)."""
import re
import unicodedata

EMPTY = ('', 'na', 'n/a', 'none', 'unknown', 'not available', '-')


def clean(x):
    return ' '.join(''.join(c for c in unicodedata.normalize('NFKD', str(x or '').casefold())
                            if not unicodedata.combining(c)).split())


def values(items):
    return tuple(dict.fromkeys(str(x).strip() for x in items if clean(x) not in EMPTY))


def typed_ids(pairs):
    out = {'registration': [], 'lei': []}
    for kind, number in pairs:
        k = clean(kind)
        v = str(number or '').strip()
        if not v:
            continue
        if k in ('lei', 'legal entity identifier', 'legal entity identifier (lei)') and re.fullmatch(r'[A-Z0-9]{20}', v.upper()):
            out['lei'].append(v.upper())
        elif k in ('business registration number', 'company registration number', 'registration number',
                   'business registration no.', 'company registration no.'):
            out['registration'].append(v)
    return {k: values(v) for k, v in out.items()}
