"""Optional OpenSanctions matching API connector (sanctions, PEP, RCA and crime data from 300+ sources).

Requires the user's own API key. OpenSanctions data is free for non-commercial use only — business use requires
a data licence. Disabled until the user stores a key and enables the source. Sends the candidate name only.
Unit-tested with simulated responses; not live-tested from the build environment.
"""
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, build_opener

from . import open_web as ow

SOURCE = 'OpenSanctions (optional key)'
URL = 'https://api.opensanctions.org/match/default'


def _post(body, key):
    req = Request(URL, data=json.dumps(body).encode(), method='POST',
                  headers={'Authorization': f'ApiKey {key}', 'Content-Type': 'application/json', 'Accept': 'application/json',
                           'User-Agent': 'AML-Intelligence/1.1'})
    try:
        with build_opener(ow.NoRedirect()).open(req, timeout=30) as r:
            raw = r.read(5_000_001)
    except HTTPError as e:
        raise ValueError(f'OpenSanctions HTTP {e.code} — check key, licence and quota') from None
    except (URLError, TimeoutError):
        raise ValueError('OpenSanctions unreachable') from None
    if len(raw) > 5_000_000:
        raise ValueError('Response too large')
    return json.loads(raw)


def query(name, key, individual=True, post=None):
    body = {'queries': {'q1': {'schema': 'Person' if individual else 'Company', 'properties': {'name': [ow.clean_name(name)]}}}}
    data = (post or _post)(body, key)
    results = (((data or {}).get('responses') or {}).get('q1') or {}).get('results')
    if not isinstance(results, list):
        raise ValueError('Unexpected OpenSanctions response')
    rows = []
    for r in results[:15]:
        if not isinstance(r, dict) or not r.get('id'):
            continue
        props = r.get('properties') or {}
        topics = ', '.join(props.get('topics', [])[:6])
        detail = (f"OpenSanctions match score {r.get('score')} (their algorithm; not an identity probability) | Topics: {topics or 'n/a'} | "
                  f"Datasets: {', '.join((r.get('datasets') or [])[:6])} | Birth dates: {', '.join(props.get('birthDate', [])[:3]) or 'n/a'} | "
                  f"Nationality: {', '.join(props.get('nationality', [])[:3]) or 'n/a'}")
        rows.append(ow.lead(SOURCE, r.get('caption') or r['id'], f"https://www.opensanctions.org/entities/{r['id']}/", name,
                            (r.get('last_change') or '')[:10], detail, 'Record last change'))
    return rows
