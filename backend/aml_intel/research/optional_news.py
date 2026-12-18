"""Opt-in free-tier API adapters; keys in memory only, never included in diagnostics."""
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.parse import urlencode
from urllib.error import HTTPError
import json
KEYS={}
SOURCES=('GNews (optional key)','NewsData.io (optional key)')
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*a,**k):return None

def fetch(source,name,key):
    if source==SOURCES[0]:
        url='https://gnews.io/api/v4/search?'+urlencode({'q':'"'+name+'"','max':10});headers={'X-Api-Key':key}
    else:
        url='https://newsdata.io/api/1/latest?'+urlencode({'q':'"'+name+'"','apikey':key});headers={}
    try:
        with build_opener(NoRedirect()).open(Request(url,headers={**headers,'Accept':'application/json','User-Agent':'AMLIntelligenceTest/0.20'}),timeout=25) as r:raw=r.read(3_000_001)
        if len(raw)>3_000_000:raise ValueError('Response too large')
        d=json.loads(raw)
        if not isinstance(d,dict):raise ValueError('Invalid response')
        return d
    except HTTPError as e:raise ValueError(f'Optional news API HTTP {e.code}; check quota and key') from None
    except Exception:raise ValueError('Optional news API unavailable or invalid response; no conclusion') from None

def query(source,name):
    from .open_web import lead, valid_url
    if not KEYS.get(source):raise ValueError('No optional API key configured')
    d=fetch(source,name,KEYS[source]); rows=d.get('articles' if source==SOURCES[0] else 'results')
    if not isinstance(rows,list):raise ValueError('Optional API returned an invalid response or quota error')
    out=[]
    for r in rows[:10]:
        if not isinstance(r,dict):continue
        url=r.get('url') if source==SOURCES[0] else r.get('link')
        if r.get('title') and valid_url(url):out.append(lead(source,r['title'],url,name,r.get('publishedAt') or r.get('pubDate') or '',str(r.get('description') or '')[:600],'Provider publication timestamp'))
    return out
