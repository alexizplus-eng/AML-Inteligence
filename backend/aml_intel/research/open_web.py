"""Keyless public discovery connectors. Results are unverified leads, not matches."""
import json, re, time
from datetime import datetime, timezone
from urllib.parse import urlencode, urlsplit, quote
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError, URLError
from email.utils import parsedate_to_datetime
import socket, unicodedata
from concurrent.futures import ThreadPoolExecutor
from threading import Event
from urllib.parse import urljoin
from . import news_feeds, optional_news, public_relations
from copy import deepcopy

MAX_BYTES = 5_000_000
SOURCES = ('GDELT News', 'GDELT Adverse', 'Wikidata', 'Wikipedia EN', 'Wikipedia EL', 'GLEIF', 'US Federal Register', 'GOV.UK Search', 'GDELT Greek adverse', 'US DOJ Press Releases', 'UK Parliament Members', 'Wikidata public roles', *news_feeds.FEEDS, 'Wikidata linked public roles', *optional_news.SOURCES)
ENGINES = {
    'Google': ('https://www.google.com/search', 'q', {}),
    'Google News': ('https://news.google.com/search', 'q', {}),
    'Bing': ('https://www.bing.com/search', 'q', {}),
    'Bing News': ('https://www.bing.com/news/search', 'q', {}),
    'Yahoo': ('https://search.yahoo.com/search', 'p', {}),
    'Yahoo News': ('https://news.search.yahoo.com/search', 'p', {}),
    'DuckDuckGo': ('https://duckduckgo.com/', 'q', {}),
    'DuckDuckGo News': ('https://duckduckgo.com/', 'q', {'ia':'news','iar':'news'}),
    'Brave': ('https://search.brave.com/search', 'q', {}),
    'Yandex': ('https://yandex.com/search/', 'text', {}),
}
TOPICS = {'General':'', 'Financial crime':'(fraud OR "money laundering" OR bribery OR corruption)',
          'Sanctions / enforcement':'(sanctions OR enforcement OR "asset freeze")',
          'Court / investigations':'(court OR indictment OR conviction OR investigation OR acquittal)',
          'PEP / public office':'(minister OR politician OR parliament OR "public office")',
          'Greek adverse media':'(απάτη OR διαφθορά OR κυρώσεις OR δικαστήριο OR ξέπλυμα)',
          'Regulatory sources':'(site:cysec.gov.cy OR site:fca.org.uk OR site:sec.gov)',
          'Investigative sources':'(site:icij.org OR site:occrp.org)',
          'News publishers':'(site:reuters.com OR site:apnews.com OR site:bbc.com)'}

PEP_SOURCES = ('UK Parliament Members', 'Wikidata public roles', 'Wikidata linked public roles')

class RateLimited(ValueError):
    def __init__(self, message, seconds=60):
        super().__init__(message)
        self.seconds=max(60,seconds)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def now(): return datetime.now(timezone.utc).isoformat()

def valid_url(url):
    try:
        u=urlsplit(url)
        return isinstance(url,str) and u.scheme in ('http','https') and bool(u.hostname) and not u.username and not u.password and not any(ord(c)<32 for c in url)
    except (ValueError,TypeError,AttributeError): return False


def clean_name(name):
    name=' '.join(str(name).split()).replace('"','').replace('\\','')
    if not name or len(name)>160: raise ValueError('Enter a name of 1–160 characters.')
    return name


def quoted(name): return '"'+clean_name(name)+'"'


def search_link(engine,name,topic):
    base,key,extras=ENGINES[engine]
    query=(quoted(name)+' '+TOPICS[topic]).strip()
    return base+'?'+urlencode({key:query,**extras})


def retry_delay(value):
    if not value: return 8
    try: return max(8, int(value))
    except (ValueError,TypeError):
        try: return max(8, int((parsedate_to_datetime(value)-datetime.now(timezone.utc)).total_seconds())+1)
        except (ValueError,TypeError,OverflowError): return 8


def get_json(base, params):
    url=base+'?'+urlencode(params,quote_via=quote)
    req=Request(url,headers={'User-Agent':'AML-Intelligence/1.1 (research tool)','Accept':'application/json'})
    # Retry only temporary failures, at most once; never bypass host/redirect checks.
    for attempt in range(2):
        try:
            with build_opener(NoRedirect()).open(req,timeout=35) as r:
                raw=r.read(MAX_BYTES+1)
        except HTTPError as e:
            code=e.code; delay=retry_delay(e.headers.get('Retry-After') if e.headers else None)
            if code==429 and 'api.gdeltproject.org'==urlsplit(base).hostname:
                raise RateLimited('HTTP 429 — rate limited; retry later',delay) from None
            if code in (429,502,503,504) and not attempt and delay<=30:
                time.sleep(delay); continue
            raise ValueError(f'HTTP {code} — '+('rate limited; retry later' if code==429 else 'source unavailable or rejected redirect')) from None
        except (TimeoutError, socket.timeout, URLError) as e:
            if not attempt and (isinstance(e,TimeoutError) or isinstance(getattr(e,'reason',None),TimeoutError)):
                time.sleep(8); continue
            raise ValueError('Network failure: '+str(e)[:200]) from None
        if len(raw)>MAX_BYTES: raise ValueError('Response exceeded size limit')
        try: data=json.loads(raw)
        except (ValueError,UnicodeError):
            notice=raw[:500].decode('utf-8','replace').strip(); low=notice.lower()
            throttled=any(x in low for x in ('too many requests','one request every','please limit requests','rate limit','wait a few'))
            if throttled and urlsplit(base).hostname=='api.gdeltproject.org':
                raise RateLimited('GDELT rate limited — '+ ' '.join(notice.split())[:180]) from None
            if throttled and not attempt:
                time.sleep(8); continue
            # Only show the plain-text notice, never HTML or the entire response.
            detail=' '.join(notice.split())[:220] if notice and '<' not in notice and '>' not in notice else 'empty or HTML response'
            raise ValueError('Non-JSON response: '+detail) from None
        if not isinstance(data,dict) or 'error' in data or 'errors' in data: raise ValueError('API returned an error or unsupported response')
        return data


def short_alias(name):
    """Flag very short single-token aliases for explicit analyst review."""
    return len(name.split()) == 1 and sum(c.isalnum() for c in name) <= 4

def research_names(names):
    return [names[0], *[n for n in names[1:] if not short_alias(n)]] if names else []

def relevance(row,names):
    # Display-only signal; do not suppress discovery leads or infer identity.
    def norm(x): return ' '.join(''.join(c for c in unicodedata.normalize('NFKD',str(x).casefold()) if not unicodedata.combining(c)).split())
    title=norm(row['title']); detail=norm(row.get('detail',''))
    for n in names:
        name=norm(n)
        if name and re.search(r'(?<!\w)'+re.escape(name)+r'(?!\w)',title): return 'Name in title'
    for n in names:
        name=norm(n)
        if name and re.search(r'(?<!\w)'+re.escape(name)+r'(?!\w)',detail): return 'Name in details'
    return 'Other lead'


def items(data,key):
    val=data.get(key)
    if not isinstance(val,list) or any(not isinstance(x,dict) for x in val): raise ValueError('Unexpected response schema')
    return val


def lead(source,title,url,query,date='',detail='',date_type='Not provided'):
    if not isinstance(title,str) or not title.strip() or not valid_url(url): raise ValueError('Missing title or valid result URL')
    return dict(source=source,title=title,url=url,query=query,date=str(date or ''),date_type=date_type,detail=str(detail or ''),accessed=now(),classification='Unverified discovery lead',review='Pending review',notes='')


def query_source(source,name,fetch=None):
    fetch=fetch or get_json
    name=clean_name(name)
    if source in optional_news.SOURCES:return optional_news.query(source,name)
    if source=='Wikidata linked public roles':return public_relations.query(name,fetch,lead)
    if source in news_feeds.FEEDS:
        return [lead(source,title,url,name,date,'Recent RSS feed only; title/description mention is not identity evidence. '+detail,'RSS publication date') for title,url,date,detail in news_feeds.query(source,name)]
    if source in ('GDELT News','GDELT Adverse','GDELT Greek adverse'):
        q=quoted(name) + (' (fraud OR corruption OR "money laundering" OR sanctions OR bribery OR conviction OR investigation OR acquittal)' if source=='GDELT Adverse' else '');
        if source=='GDELT Greek adverse': q=quoted(name)+' (fraud OR corruption OR sanctions OR investigation) sourcelang:greek'
        d=fetch('https://api.gdeltproject.org/api/v2/doc/doc',dict(query=q,mode='artlist',format='json',maxrecords=75,sort='DateDesc'))
        return [lead(source,a.get('title'),a.get('url'),q,a.get('seendate'),f"Publisher domain: {a.get('domain','')} | Language: {a.get('language','')} | Source country: {a.get('sourcecountry','')}",'GDELT observed date; not publication date') for a in items(d,'articles')]
    if source=='Wikidata':
        d=fetch('https://www.wikidata.org/w/api.php',dict(action='wbsearchentities',search=name,language='en',format='json',limit=20,type='item'))
        rows=[]
        for a in items(d,'search'):
            key=a.get('id','')
            if not re.fullmatch(r'Q\d+',key):raise ValueError('Invalid Wikidata ID')
            rows.append(lead(source,a.get('label'),f'https://www.wikidata.org/wiki/{key}',name,detail=a.get('description','')))
        return rows
    if source in ('Wikipedia EN','Wikipedia EL'):
        lang='en' if source.endswith('EN') else 'el'; base=f'https://{lang}.wikipedia.org'
        d=fetch(base+'/w/api.php',dict(action='query',list='search',srsearch=quoted(name),srlimit=20,format='json'))
        return [lead(source,a.get('title'),base+'/?curid='+str(int(a['pageid'])),quoted(name),a.get('timestamp'),detail='Encyclopedia search result; check cited sources.',date_type='Page revision timestamp') for a in items(d.get('query',{}),'search')]
    if source=='GLEIF':
        d=fetch('https://api.gleif.org/api/v1/lei-records',{'filter[entity.legalName]':name,'page[size]':30})
        rows=[]
        for a in items(d,'data'):
            att=a['attributes']; ent=att['entity']; lei=att['lei']; reg=att.get('registration',{})
            if not re.fullmatch(r'[A-Z0-9]{20}',lei):raise ValueError('Invalid LEI')
            rows.append(lead(source,ent['legalName']['name'],'https://api.gleif.org/api/v1/lei-records/'+lei,name,reg.get('lastUpdateDate'),f"LEI: {lei} | Jurisdiction: {ent.get('jurisdiction')} | Registration status: {reg.get('status')}",'LEI record update'))
        return rows
    if source=='US Federal Register':
        q=quoted(name); d=fetch('https://www.federalregister.gov/api/v1/documents.json',{'conditions[term]':q,'per_page':30,'order':'newest'})
        return [lead(source,a.get('title'),a.get('html_url'),q,a.get('publication_date'),a.get('abstract',''),'Publication date') for a in items(d,'results')]
    if source=='GOV.UK Search':
        q=quoted(name); d=fetch('https://www.gov.uk/api/search.json',{'q':q,'count':30,'fields':'title,link,description,public_timestamp'})
        rows=[]
        for a in items(d,'results'):
            link=a.get('link','')
            if not isinstance(link,str) or not link.startswith('/') or link.startswith('//'): raise ValueError('Unexpected GOV.UK result link')
            url=urljoin('https://www.gov.uk/',link)
            if urlsplit(url).hostname!='www.gov.uk': raise ValueError('Unexpected GOV.UK host')
            rows.append(lead(source,a.get('title'),url,q,a.get('public_timestamp'),a.get('description',''),'Public timestamp; not necessarily publication date'))
        return rows
    if source=='US DOJ Press Releases':
        q=quoted(name); d=fetch('https://www.justice.gov/api/v1/press_releases.json',{'parameters[title]':q,'fields':'title,url,date,uuid','pagesize':30,'sort':'date','direction':'DESC'})
        rows=[]
        for a in items(d,'results'):
            url=a.get('url'); date=''
            if not valid_url(url) or urlsplit(url).hostname not in ('justice.gov','www.justice.gov'):raise ValueError('Unexpected DOJ result URL')
            if a.get('date'):
                date=datetime.fromtimestamp(int(a['date']),timezone.utc).date().isoformat()
            rows.append(lead(source,a.get('title'),url,q,date,'DOJ title search only; read the release and verify case status.','DOJ release date'))
        return rows
    if source=='UK Parliament Members':
        d=fetch('https://members-api.parliament.uk/api/Members/Search',{'Name':name,'skip':0,'take':20})
        rows=[]
        for item in items(d,'items'):
            a=item['value']; mid=int(a['id']); membership=a.get('latestHouseMembership') or {}
            if mid<=0:raise ValueError('Invalid Parliament member ID')
            detail=f"UK parliamentary member record | House: {membership.get('house','Unknown')} | Membership: {membership.get('membershipStartDate','Unknown')} to {membership.get('membershipEndDate') or 'not supplied'} | Contains Parliamentary information licensed under the Open Parliament Licence v3.0. Verify office and identity."
            rows.append(lead(source,a.get('nameDisplayAs') or a.get('nameListAs'),f'https://members.parliament.uk/member/{mid}/career',name,detail=detail))
        return rows
    if source=='Wikidata public roles':
        base='https://www.wikidata.org/w/api.php'
        d=fetch(base,dict(action='wbsearchentities',search=name,language='en',format='json',limit=15,type='item'))
        ids=[a['id'] for a in items(d,'search') if re.fullmatch(r'Q\d+',str(a.get('id','')))]
        if not ids:return []
        ents=fetch(base,dict(action='wbgetentities',ids='|'.join(ids),props='labels|descriptions|claims',languages='en',format='json')).get('entities')
        if not isinstance(ents,dict) or any(i not in ents for i in ids):raise ValueError('Incomplete Wikidata entity response')
        rows=[]
        def values(claims,p):
            return [x.get('mainsnak',{}).get('datavalue',{}).get('value') for x in claims.get(p,[]) if x.get('rank')!='deprecated']
        for key in ids:
            ent=ents[key]; claims=ent.get('claims',{}); types=values(claims,'P31')
            if not any(isinstance(v,dict) and v.get('id')=='Q5' for v in types):continue
            roles=[v['id'] for v in values(claims,'P39') if isinstance(v,dict) and re.fullmatch(r'Q\d+',str(v.get('id','')))]
            if not roles:continue
            title=ent.get('labels',{}).get('en',{}).get('value') or key
            desc=ent.get('descriptions',{}).get('en',{}).get('value','')
            dob=[v.get('time','') for v in values(claims,'P569') if isinstance(v,dict)]
            detail=f"Wikidata description: {desc} | Position-held claims: {', '.join('https://www.wikidata.org/wiki/'+i for i in roles)} | Birth date claims (precision varies): {', '.join(dob) or 'not supplied'} | Public role lead only; not necessarily a political office or PEP. Verify underlying references and dates."
            rows.append(lead(source,title,f'https://www.wikidata.org/wiki/{key}#P39',name,detail=detail))
        return rows
    raise ValueError('Unknown source')


def paced_wait(cancel, seconds):
    return cancel.wait(seconds)

def run(names,kind,emit,enabled=None,cancel=None,plan=None,cooldown=None,cache=None):
    """Run independent provider groups concurrently; keep each provider sequential."""
    cancel=cancel or Event()
    cooldown={} if cooldown is None else cooldown
    def group(sources):
        last_gdelt=cooldown.get('gdelt_last',0); gdelt_limited=time.monotonic()<cooldown.get('gdelt_until',0)
        for source in sources:
            if plan is not None and source not in plan:continue
            queries=names if plan is None else plan[source]
            if enabled is not None and source not in enabled:
                emit('status',(source,'Skipped — disabled',0)); continue
            if source in optional_news.SOURCES and not optional_news.KEYS.get(source):
                emit('status',(source,'Skipped — optional key not configured',0));continue
            if source=='GLEIF' and kind!='Corporate':
                emit('status',(source,'Skipped — corporate only',0)); continue
            if source in PEP_SOURCES and kind!='Individual':
                emit('status',(source,'Skipped — individual only',0)); continue
            seen=set(); total=0; failures=0; completed=0; deferred=0
            for index,name in enumerate(queries):
                if cancel.is_set(): break
                cached=cache.get((source,name)) if cache is not None and plan is None and source.startswith('GDELT') else None
                if cached and time.monotonic()-cached[0]<900:
                    completed+=1
                    for row in deepcopy(cached[1]):
                        if row['url'] not in seen:
                            seen.add(row['url']);total+=1;row['relevance']=relevance(row,names);row['cache_note']='Session cache — original access time retained';emit('lead',row)
                    continue
                if source.startswith('GDELT') and gdelt_limited:
                    deferred+=1; emit('error',dict(source=source,query=name,error='Deferred — GDELT provider cooldown active; not attempted. Retry later.',accessed=now(),deferred=True)); continue
                if source.startswith('GDELT'):
                    if paced_wait(cancel,max(0,30-(time.monotonic()-last_gdelt))): break
                emit('status',(source,f'Query {index+1}/{len(queries)}',total))
                try:
                    rows=query_source(source,name); completed+=1
                    if cache is not None and source.startswith('GDELT'):cache[(source,name)]=(time.monotonic(),deepcopy(rows))
                    if plan is not None:emit('recovered',(source,name))
                    for row in rows:
                        if row['url'] not in seen:
                            seen.add(row['url']); total+=1; row['relevance']=relevance(row,names); emit('lead',row)
                except Exception as e:
                    failures+=1; emit('error',dict(source=source,query=name,error=str(e)[:400],accessed=now()))
                    if source.startswith('GDELT') and any(x in str(e).lower() for x in ('http 429','too many requests','one request every','please limit requests','rate limit','wait a few')):
                        gdelt_limited=True
                        cooldown['gdelt_until']=time.monotonic()+max(180,getattr(e,'seconds',60))
                finally:
                    if source.startswith('GDELT'):
                        last_gdelt=time.monotonic(); cooldown['gdelt_last']=last_gdelt
            status=('Cancelled — incomplete' if completed+failures+deferred<len(queries) else 'Unavailable — rate limited / deferred' if not completed and deferred else 'Unavailable' if not completed else 'Partial — errors / deferred' if deferred else 'Partial — errors' if failures else 'Completed — limited coverage')
            emit('status',(source,status,total))
    # Keep GDELT calls together, and avoid concurrent Wikipedia/Wikidata queries.
    groups=[tuple(s for s in SOURCES if s.startswith('GDELT')), ('Wikidata','Wikipedia EN','Wikipedia EL','Wikidata public roles','Wikidata linked public roles')]
    groups.extend((s,) for s in SOURCES if not s.startswith('GDELT') and s not in groups[1])
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs=[pool.submit(group,g) for g in groups]
        for job in jobs: job.result()
    emit('done',None)
