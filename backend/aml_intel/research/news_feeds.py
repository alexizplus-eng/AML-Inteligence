"""Recent public institutional RSS, searched locally. Not a full news archive."""
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
from ..identity.fields import clean
from html import unescape
import re

FEEDS = {
    'EU Council press RSS':'https://www.consilium.europa.eu/en/rss/pressreleases.ashx',
    'UN News RSS':'https://news.un.org/feed/subscribe/en/news/all/rss.xml',
}
LIMIT=8_000_000

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

def download(url):
    if url not in FEEDS.values():raise ValueError('Unapproved RSS endpoint')
    request=Request(url,headers={'Accept':'application/rss+xml, application/xml, text/xml','User-Agent':'AML-Intelligence/1.1 (RSS reader)'})
    with build_opener(NoRedirect()).open(request,timeout=25) as response:
        if response.geturl()!=url:raise ValueError('Unexpected RSS redirect')
        return response.read(LIMIT+1)

def plain(s):return ' '.join(unescape(re.sub(r'<[^>]*>',' ',s or '')).split())

def parse(raw,name,allow_dtd=False):
    if len(raw)>LIMIT:raise ValueError('RSS exceeds 8 MB size limit')
    if b'\x00' in raw:raise ValueError('Unsupported RSS encoding or NUL byte')
    if b'<!ENTITY' in raw.upper():raise ValueError('RSS entity declarations rejected')
    if b'<!DOCTYPE' in raw.upper() and not allow_dtd:raise ValueError('RSS DTD rejected')
    from defusedxml.ElementTree import fromstring
    root=fromstring(raw,forbid_dtd=not allow_dtd,forbid_entities=True,forbid_external=True)
    for node in root.iter():node.tag=node.tag.rsplit('}',1)[-1]
    if root.tag!='rss' or root.find('channel') is None:raise ValueError('Unexpected RSS schema')
    query=clean(name)
    if not query:raise ValueError('Empty name')
    result=[]
    for item in root.findall('channel/item'):
        title=plain(item.findtext('title')); description=plain(item.findtext('description')); link=(item.findtext('link') or '').strip()
        if not title or not link:raise ValueError('RSS item missing title or link')
        if re.search(r'(?<!\w)'+re.escape(query)+r'(?!\w)',clean(title+' '+description)):
            result.append((title,link,item.findtext('pubDate') or '',description[:1500]))
    return result

def query(source,name):
    return parse(download(FEEDS[source]),name,allow_dtd=source=='UN News RSS')
