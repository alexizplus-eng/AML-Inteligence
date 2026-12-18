"""Experimental UN, UK and EU bulk XML name-screening adapters."""
from datetime import datetime, timezone
from hashlib import sha256
from urllib.parse import urlsplit, urljoin
from urllib.request import build_opener, HTTPRedirectHandler, Request, HTTPSHandler
import xml.etree.ElementTree as ET
from .ofac import Entry, search, MAX_BYTES
from .tls import eu_context
from ...identity.fields import values, typed_ids

CONFIG = {
    'EU': ('https://webgate.ec.europa.eu/fsd/fsf/public/files/xmlFullSanctionsList_1_1/content?token=dG9rZW4tMjAxNw', 'https://data.europa.eu/data/datasets/consolidated-list-of-persons-groups-and-entities-subject-to-eu-financial-sanctions?locale=en', 1000),
    'UN': ('https://scsanctions.un.org/resources/xml/en/consolidated.xml', 'https://main.un.org/securitycouncil/en/content/un-sc-consolidated-list', 500),
    'UK': ('https://sanctionslist.fcdo.gov.uk/docs/UK-Sanctions-List.xml', 'https://www.gov.uk/government/publications/the-uk-sanctions-list', 1000),
}

def text(n, tag):
    return (n.findtext(tag) or '').strip()

def valid(s):
    return bool(s and s.casefold() not in ('na','n/a','not available','none','-'))

def unique(items):
    return tuple(dict.fromkeys(x for x in items if valid(x)))

def parse(raw, key):
    if len(raw) > MAX_BYTES or b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper() or b'\x00' in raw:
        raise ValueError('Unsafe or oversized XML; only standard UTF-8 XML supported')
    root = ET.fromstring(raw)
    for node in root.iter():
        node.tag = node.tag.rsplit('}',1)[-1]
    result = []
    if key == 'UN':
        if root.tag != 'CONSOLIDATED_LIST': raise ValueError('Unexpected UN XML root')
        groups = [(root.findall('INDIVIDUALS/INDIVIDUAL'), 'Individual'), (root.findall('ENTITIES/ENTITY'), 'Entity')]
        if not all(nodes for nodes, _ in groups): raise ValueError('Missing UN list section')
        for nodes, kind in groups:
            for n in nodes:
                primary = ' '.join(x for x in (text(n,t) for t in ('FIRST_NAME','SECOND_NAME','THIRD_NAME','FOURTH_NAME')) if valid(x))
                aliases = unique([text(n,'NAME_ORIGINAL_SCRIPT'), *[text(a,'ALIAS_NAME') for a in n.findall('INDIVIDUAL_ALIAS') + n.findall('ENTITY_ALIAS')]])
                uid = text(n,'REFERENCE_NUMBER') or text(n,'DATAID')
                result.append(Entry(uid,primary,kind,aliases,unique([text(n,'UN_LIST_TYPE')]),text(n,'COMMENTS1'), {'dob':values(text(a,'DATE') or text(a,'YEAR') for a in n.findall('INDIVIDUAL_DATE_OF_BIRTH')), 'nationality':values(text(a,'VALUE') for a in n.findall('NATIONALITY')), 'address_country':values(text(a,'COUNTRY') for a in n.findall('INDIVIDUAL_ADDRESS')+n.findall('ENTITY_ADDRESS'))}))
        published = root.get('dateGenerated') or 'Not provided'
    elif key == 'UK':
        nodes = root.findall('.//Designation')
        if not nodes: raise ValueError('Missing UK designations')
        for n in nodes:
            names = []
            for a in n.findall('Names/Name'):
                name = ' '.join(x for x in (text(a,f'Name{i}') for i in range(1,7)) if valid(x))
                if name: names.append((name,text(a,'NameType')))
            primary = next((name for name, kind in names if 'primary' in kind.casefold()), names[0][0] if names else '')
            aliases = unique([name for name,_ in names if name != primary] + [(a.text or '').strip() for a in n.iter('NameNonLatinScript')])
            result.append(Entry(text(n,'UniqueID'),primary,text(n,'IndividualEntityShip'),aliases,unique([text(n,'RegimeName')]),text(n,'OtherInformation'), {'dob':values((a.text or '').strip() for a in n.findall('.//DOB')), 'nationality':values((a.text or '').strip() for a in n.findall('.//Nationality')), 'address_country':values(text(a,'AddressCountry') for a in n.findall('Addresses/Address')), **typed_ids(('Business registration number',a.text or '') for a in n.findall('.//BusinessRegistrationNumber'))}))
        published = text(root,'DateGenerated') or root.get('dateGenerated') or 'Not provided'
    elif key == 'EU':
        if root.tag != 'export': raise ValueError('Unexpected EU FSF XML root')
        nodes = root.findall('sanctionEntity')
        if not nodes: raise ValueError('Missing EU sanction entities')
        for n in nodes:
            names = []
            for a in n.findall('nameAlias'):
                name = (a.get('wholeName') or '').strip() or ' '.join(x for x in ((a.get(k) or '').strip() for k in ('firstName','middleName','lastName')) if x)
                if valid(name): names.append((name, (a.get('strong') or '').lower()))
            primary = next((name for name, strength in names if strength == 'true'), names[0][0] if names else '')
            aliases = unique([name for name,_ in names if name != primary])
            subject = n.find('subjectType')
            code = subject.get('code','') if subject is not None else ''
            kind = {'person':'Individual','enterprise':'Entity'}.get(code, code or 'Unknown')
            regs = n.findall('regulation') + n.findall('regulationSummary')
            programs = unique([(r.get('programme') or r.get('program') or '').strip() for r in regs])
            legal = unique([(r.get('publicationUrl') or '').strip() for r in regs])
            remarks = unique([' '.join(r.itertext()).strip() for r in n.findall('remark')])
            info = '; '.join([*remarks, *('Legal reference: '+u for u in legal)])
            uid = (n.get('euReferenceNumber') or n.get('logicalId') or '').strip()
            result.append(Entry(uid,primary,kind,aliases,programs,info, {'dob':values(a.get('birthdate') or a.get('year') or '' for a in n.findall('birthdate')), 'nationality':values(a.get('countryDescription') or a.get('countryIso2Code') or '' for a in n.findall('citizenship')), 'address_country':values(a.get('countryDescription') or a.get('countryIso2Code') or '' for a in n.findall('address')), **typed_ids((a.get('identificationTypeDescription',''),a.get('number','')) for a in n.findall('identification'))}))
        published = root.get('generationDate') or root.get('generatedAt') or root.get('dateGenerated') or 'Not provided'
    else: raise ValueError('Unknown source')
    if not result or any(not e.uid or not e.name for e in result):
        raise ValueError('Missing record ID or primary name; screening stopped')
    if len({e.uid for e in result}) != len(result): raise ValueError('Duplicate record IDs; screening stopped')
    return result, published

UN_BLOB_HOST = 'unsolprodfiles.blob.core.windows.net'

def check_destination(key, url):
    p = urlsplit(url); expected = urlsplit(CONFIG[key][0])
    if p.scheme != 'https' or p.port not in (None,443) or p.username is not None or p.password is not None:
        raise ValueError('Unsafe download destination: ' + str(p.hostname))
    if p.hostname == expected.hostname and p.path == expected.path:
        if key == 'EU' and p.query not in (expected.query, ''):
            raise ValueError('Unexpected EU download query')
        return
    # The official UN XML endpoint may redirect to its dedicated Azure account.
    # Restrict to that exact host; the downloaded body must still pass UN XML checks.
    if key == 'UN' and p.hostname == UN_BLOB_HOST and p.path.lower().endswith('.xml'):
        return
    raise ValueError('Unexpected download destination: ' + str(p.hostname) + ' (path must be an approved XML resource)')

class Redirect(HTTPRedirectHandler):
    def __init__(self,key): self.key=key
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        check_destination(self.key,urljoin(req.full_url,newurl))
        return super().redirect_request(req,fp,code,msg,headers,newurl)

def download(key):
    """Download the official XML (validated destination) and return (raw bytes, safe final URL).
    For the EU, the public 1.1 file is tried with the long-standing public token first, then without it."""
    if key == 'EU':
        try:
            return _download(key, CONFIG[key][0])
        except Exception:
            return _download(key, urlsplit(CONFIG[key][0])._replace(query='').geturl())
    return _download(key, CONFIG[key][0])


def _download(key, url):
    check_destination(key,url)
    req=Request(url,headers={'User-Agent':'AML-Intelligence/1.0','Accept':'application/xml, text/xml, */*'})
    handlers = [Redirect(key)]
    if key == 'EU':
        handlers.append(HTTPSHandler(context=eu_context()))
    with build_opener(*handlers).open(req,timeout=60) as resp:
        final_url = resp.geturl()
        check_destination(key,final_url); raw=resp.read(MAX_BYTES+1)
    if len(raw) > MAX_BYTES: raise ValueError('Source exceeds download limit')
    return raw, urlsplit(final_url)._replace(query='', fragment='').geturl()


def dataset(key):
    url, page, minimum = CONFIG[key]
    check_destination(key,url)
    req=Request(url,headers={'User-Agent':'AML-Intelligence/1.1','Accept':'application/xml, text/xml, */*'})
    handlers = [Redirect(key)]
    if key == 'EU':
        handlers.append(HTTPSHandler(context=eu_context()))
    with build_opener(*handlers).open(req,timeout=30) as resp:
        final_url = resp.geturl()
        check_destination(key,final_url); raw=resp.read(MAX_BYTES+1)
    # Never display or retain temporary signed URL query parameters.
    final = urlsplit(final_url)
    safe_url = final._replace(query="", fragment="").geturl()
    entries, published = parse(raw,key)
    if len(entries)<minimum: raise ValueError('Unexpectedly small dataset; screening stopped')
    return entries, {'count':len(entries),'published':published,'accessed':datetime.now(timezone.utc).isoformat(timespec='seconds'),'sha256':sha256(raw).hexdigest(),'source':url if key != 'EU' else urlsplit(url)._replace(query='').geturl(),'final_source':safe_url,'mode':'Automatic HTTPS download'}


def run(key, inputs):
    entries,meta=dataset(key)
    return search(entries,inputs),meta
