"""Optional third-party Google result provider. No key persistence or redirects."""
import json
from urllib.request import Request, build_opener
from urllib.error import HTTPError, URLError
from . import open_web as ow

def query(name,key,adverse=False):
    q=ow.quoted(name)+(' '+ow.TOPICS['Financial crime'] if adverse else '')
    return search(q,key)


def search(q,key):
    req=Request('https://google.serper.dev/search',data=json.dumps({'q':q,'num':10}).encode(),headers={'X-API-KEY':key,'Content-Type':'application/json','Accept':'application/json'},method='POST')
    try:
        with build_opener(ow.NoRedirect()).open(req,timeout=25) as response:raw=response.read(2_000_001)
    except HTTPError as e:raise ValueError(f'Google via Serper HTTP {e.code} — check quota / access; no automatic retry') from None
    except (URLError,TimeoutError):raise ValueError('Google via Serper connection unavailable') from None
    if len(raw)>2_000_000:raise ValueError('Google result exceeded size limit')
    data=json.loads(raw);organic=data.get('organic')
    if not isinstance(organic,list):raise ValueError('Unexpected Google result schema')
    out=[]
    for r in organic:
        if isinstance(r,dict) and ow.valid_url(r.get('link','')) and isinstance(r.get('title'),str) and r['title'].strip():out.append(ow.lead('Google via Serper',r['title'],r['link'],q,detail=str(r.get('snippet',''))[:1500]))
    return out
