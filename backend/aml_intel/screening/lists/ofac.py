"""Development-only local name screening against the official OFAC SDN XML."""
from dataclasses import dataclass, field
from ...identity.fields import values, typed_ids
from datetime import datetime, timezone
from difflib import SequenceMatcher
from hashlib import sha256
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.parse import urlsplit, urljoin
import xml.etree.ElementTree as ET
from ...identity.normalize import normalize_name

DATA_URL = 'https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/SDN.XML'
CONS_URL = 'https://sanctionslistservice.ofac.treas.gov/api/PublicationPreview/exports/CONSOLIDATED.XML'
SEARCH_URL = 'https://sanctionssearch.ofac.treas.gov/'
SOURCE_URL = 'https://ofac.treas.gov/sanctions-list-service'
MAX_BYTES = 60 * 1024 * 1024

@dataclass(frozen=True)
class Entry:
    uid: str
    name: str
    kind: str
    aliases: tuple
    programs: tuple
    remarks: str
    identity: dict = field(default_factory=dict)


def parse_xml(raw):
    root = ET.fromstring(raw)
    for node in root.iter():
        node.tag = node.tag.rsplit('}', 1)[-1]
    if root.tag != 'sdnList':
        raise ValueError('Unexpected OFAC file format')
    def name(node):
        return ' '.join(x for x in (node.findtext('firstName', '').strip(), node.findtext('lastName', '').strip()) if x)
    entries = []
    for n in root.findall('sdnEntry'):
        uid, primary = n.findtext('uid', '').strip(), name(n)
        if not uid or not primary:
            raise ValueError('Missing entry ID or name in source')
        entries.append(Entry(uid, primary, n.findtext('sdnType', ''), tuple(name(a) for a in n.findall('akaList/aka') if name(a)), tuple(p.text or '' for p in n.findall('programList/program')), n.findtext('remarks', ''), {'dob':values(a.findtext('dateOfBirth','') for a in n.findall('dateOfBirthList/dateOfBirthItem')), 'nationality':values(a.findtext('country','') for a in n.findall('nationalityList/nationality')), 'address_country':values(a.findtext('country','') for a in n.findall('addressList/address')), **typed_ids((a.findtext('idType',''),a.findtext('idNumber','')) for a in n.findall('idList/id'))}))
    if not entries:
        raise ValueError('Empty OFAC dataset')
    count = root.findtext('publshInformation/Record_Count')
    if count and int(count) != len(entries):
        raise ValueError('OFAC record count mismatch')
    return entries, root.findtext('publshInformation/Publish_Date', 'Not provided')


def search(entries, inputs, threshold=0.85):
    queries = [normalize_name(s) for s in inputs if normalize_name(s)]
    if not queries:
        raise ValueError('Enter a valid name')
    def score(a,b):
        if a == b or sorted(a.split()) == sorted(b.split()):
            return 1.0
        return SequenceMatcher(None, a, b, autojunk=False).ratio()
    results = []
    for e in entries:
        best = (0.0, '')
        for original in (e.name, *e.aliases):
            norm = normalize_name(original)
            if norm:
                for q in queries:
                    s = score(q, norm)
                    if s > best[0]: best = (s, original)
        if best[0] >= threshold:
            results.append((best[0], e, best[1]))
    return sorted(results, key=lambda x: (-x[0], x[1].uid))


# Restrict every redirect to official HTTPS hosts and the exact observed SLS GovCloud bucket.
SLS_CLOUD_HOST = 'wc2h-sls-prod-public-published.s3.us-gov-west-1.amazonaws.com'
OFFICIAL_HOSTS = frozenset({'sanctionslistservice.ofac.treas.gov', 'sanctionslist.ofac.treas.gov', 'ofac.treasury.gov', 'www.treasury.gov', 'home.treasury.gov'})


def check_destination(url, filename='sdn.xml'):
    p = urlsplit(url)
    allowed = p.hostname in OFFICIAL_HOSTS or (
        p.hostname == SLS_CLOUD_HOST and p.path.startswith('/Published/')
        and p.path.rsplit('/', 1)[-1].lower() == filename
        and not any(part in ('..', '.') for part in p.path.split('/'))
    )
    if (p.scheme != 'https' or not allowed or
            p.username is not None or p.password is not None or p.port not in (None, 443)):
        raise ValueError(f'Unexpected download destination: {p.hostname or "unknown host"}. Use the official data page and import SDN.XML manually. Do not disable security checks.')


class OfficialRedirect(HTTPRedirectHandler):
    filename = 'sdn.xml'

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_destination(urljoin(req.full_url, newurl), self.filename)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def process(raw, inputs, source, mode):
    if len(raw) > MAX_BYTES:
        raise ValueError('Source exceeds download limit')
    # The official legacy XML does not need DTDs or custom entities.
    if b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
        raise ValueError('Unexpected XML declaration: DTD/entities not allowed')
    entries, published = parse_xml(raw)
    if len(entries) < 1000:
        raise ValueError('Unexpectedly small SDN list; screening stopped')
    return search(entries, inputs), {'count':len(entries), 'published':published, 'accessed':datetime.now(timezone.utc).isoformat(timespec='seconds'), 'sha256':sha256(raw).hexdigest(), 'source':source, 'mode':mode}


def download(url=DATA_URL):
    fname = url.rsplit('/', 1)[-1].lower()
    check_destination(url, fname)
    redirect = OfficialRedirect()
    redirect.filename = fname
    req = Request(url, headers={'User-Agent':'AML-Intelligence/1.1 (+sanctions screening)', 'Accept':'application/xml, text/xml, */*'})
    with build_opener(redirect).open(req, timeout=60) as resp:
        check_destination(resp.geturl(), fname)
        raw = resp.read(MAX_BYTES + 1)
        # Avoid displaying or recording query strings (which may contain temporary tokens).
        p = urlsplit(resp.geturl())
        source = f'{p.scheme}://{p.hostname}{p.path}'
    return raw, source

def run(inputs):
    raw,source=download()
    return process(raw, inputs, source, 'Automatic HTTPS download')

def dataset():
    raw,source=download()
    if len(raw)>MAX_BYTES or b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper() or b'\x00' in raw:raise ValueError('Unsafe XML')
    entries,published=parse_xml(raw)
    if len(entries)<1000:raise ValueError('Unexpectedly small SDN list')
    return entries,{'count':len(entries),'published':published,'accessed':datetime.now(timezone.utc).isoformat(),'sha256':sha256(raw).hexdigest(),'source':source,'mode':'Automatic HTTPS download (batch snapshot)'}

def run_local(inputs, path):
    from pathlib import Path
    with open(path, 'rb') as f:
        raw = f.read(MAX_BYTES + 1)
    return process(raw, inputs, Path(path).name, 'Manual XML import — origin and freshness not independently verified')
