"""Targeted public-source research for screening candidates (OSINT / adverse media / PEP / corporate).

* Runs only after explicit analyst consent; sends **candidate names only** (no customer attributes, no report text).
* Uses the keyless official/public APIs from v0.30 plus optional keyed APIs that are disabled until the analyst
  enables them and stores a key. Search engines without a licensed API are offered as clearly-labelled manual
  browser links — they are never scraped or presented as automatic integrations.
* Results are "Search snippet only" until an analyst verifies the original source.
* Topic and legal-stage labels are keyword hints for triage, not findings.
"""
import re
import threading
import time
from urllib.parse import urlsplit

from . import google_optional, open_web, opensanctions, optional_news
from ..identity.normalize import split_aliases

CATALOGUE = {
    # name: (category, description, requires_key, paid_possible)
    'GDELT News': ('News', 'GDELT 2.0 global news index (keyword search, ~3 months).', False, False),
    'GDELT Adverse': ('Adverse media', 'GDELT news filtered by financial-crime keywords.', False, False),
    'GDELT Greek adverse': ('Adverse media', 'GDELT Greek-language adverse keywords.', False, False),
    'Wikidata': ('Public information', 'Wikidata entity search.', False, False),
    'Wikipedia EN': ('Public information', 'English Wikipedia search.', False, False),
    'Wikipedia EL': ('Public information', 'Greek Wikipedia search.', False, False),
    'GLEIF': ('Corporate', 'Global LEI Foundation — legal entity records (corporate cases).', False, False),
    'US Federal Register': ('Official / regulatory', 'US Federal Register documents.', False, False),
    'GOV.UK Search': ('Official / regulatory', 'GOV.UK site search (incl. OFSI notices).', False, False),
    'US DOJ Press Releases': ('Official / regulatory', 'US Department of Justice press releases (title search).', False, False),
    'UK Parliament Members': ('PEP', 'UK Parliament members API (individuals).', False, False),
    'Wikidata public roles': ('PEP', 'Wikidata position-held claims (individuals).', False, False),
    'Wikidata linked public roles': ('RCA', 'Wikidata family links to public-role holders (individuals).', False, False),
    'EU Council press RSS': ('Official / regulatory', 'Recent EU Council press releases (RSS, recent items only).', False, False),
    'UN News RSS': ('News', 'Recent UN News items (RSS, recent items only).', False, False),
    'GNews (optional key)': ('News', 'GNews API — free tier is non-commercial; requires your own key.', True, True),
    'NewsData.io (optional key)': ('News', 'NewsData.io API — free tier limits apply; requires your own key.', True, True),
    'OpenSanctions (optional key)': ('PEP', 'OpenSanctions matching API: sanctions, PEPs, RCAs and crime-related lists from 300+ sources. Free for non-commercial use only; business use needs a licence.', True, True),
    'Google via Serper (optional key)': ('Search engine', 'Third-party Google results via Serper.dev — requires your own key; quota/paid plans.', True, True),
}
MANUAL_ENGINES = list(open_web.ENGINES)
MANUAL_OFFICIAL = {
    'CySEC announcements': 'https://www.cysec.gov.cy/en-GB/public-info/',
    'FCA Warning List / Register': 'https://register.fca.org.uk/s/search?predefined=U&q={q}',
    'SEC litigation releases': 'https://efts.sec.gov/LATEST/search-index?q={q}',
    'FINRA BrokerCheck': 'https://brokercheck.finra.org/search/genericsearch/grid?query={q}',
    'OpenCorporates (manual)': 'https://opencorporates.com/companies?q={q}',
    'Companies House (manual)': 'https://find-and-update.company-information.service.gov.uk/search?q={q}',
    'ICIJ Offshore Leaks (manual)': 'https://offshoreleaks.icij.org/search?q={q}',
    'OCCRP Aleph (manual)': 'https://aleph.occrp.org/search?q={q}',
}
DEFAULT_ENABLED = [k for k, v in CATALOGUE.items() if not v[2]]

TOPICS = {
    'Money laundering': r'money.?launder|laundering|ξέπλυμα|отмывани',
    'Fraud': r'\bfraud|\bscam|ponzi|embezzl|απάτη|мошенни',
    'Corruption': r'corrupt|kickback|διαφθορ|коррупц',
    'Bribery': r'brib|δωροδοκ|взятк',
    'Terrorist financing': r'terror(?:ist|ism) financ|financ\w* (?:of )?terror|τρομοκρατ',
    'Sanctions': r'sanction|asset freeze|ofac|designated|κυρώσ|санкци',
    'Regulatory': r'regulator|fined|penalt|enforcement|cysec|\bfca\b|\bsec\b|finra|licen[cs]e (?:revoked|suspended)',
    'Organised crime': r'organi[sz]ed crime|mafia|cartel|racketeer|gang',
    'Human trafficking': r'human trafficking|traffick|smuggl',
    'Tax offences': r'tax (?:evasion|fraud|offen)|φοροδιαφυγ',
    'Court proceedings': r'court|trial|lawsuit|indict|prosecut|δικαστ|суд',
}
LEGAL_STAGES = [  # most definitive first
    ('Acquittal / dismissed', r'acquit|cleared of|charges (?:were )?dropped|dismiss|not guilty|overturned|exonerat|αθώ'),
    ('Conviction', r'convicted|sentenced|found guilty|pleaded guilty|pleads guilty|jailed|imprisoned|καταδικ'),
    ('Charged / indicted', r'charged|indicted|indictment|arraign|prosecuted|κατηγορ'),
    ('Investigation', r'investigat|probe|raid|under scrutiny|έρευν'),
    ('Allegation', r'alleg|accused|claim|suspect|reportedly'),
]


def classify(text):
    t = (text or '').lower()
    topics = [k for k, rx in TOPICS.items() if re.search(rx, t)]
    stage = next((k for k, rx in LEGAL_STAGES if re.search(rx, t)), None)
    return topics, stage


def query_names(candidate_name, aliases=(), individual=True):
    names = [candidate_name, *[a for a in aliases if a and a != candidate_name]]
    names = open_web.research_names(names)[:4]
    if individual and len(candidate_name.split()) == 2:
        rev = ' '.join(reversed(candidate_name.split()))
        if rev not in names:
            names.append(rev)
    return names[:5]


def manual_links(name):
    from urllib.parse import quote_plus
    links = [dict(engine=e, topic=t, url=open_web.search_link(e, name, t), kind='Manual browser search — not an automatic integration')
             for e in ('Google', 'Google News', 'Bing', 'Bing News', 'DuckDuckGo', 'Brave', 'Yahoo') for t in ('General', 'Financial crime')]
    links += [dict(engine=k, topic='Official / registry', url=v.replace('{q}', quote_plus(name)), kind='Manual browser search — not an automatic integration')
              for k, v in MANUAL_OFFICIAL.items()]
    return links


_cooldown, _cache, _lock = {}, {}, threading.Lock()


def run(names, individual, enabled, keys, job=None, cancel=None):
    """Run enabled sources for the names. Returns dict(leads=[...], statuses={...}, errors=[...])."""
    enabled = [s for s in enabled if s in CATALOGUE]
    leads, errors, statuses = [], [], {}
    optional_news.KEYS.clear()
    for k in optional_news.SOURCES:
        if keys.get(k):
            optional_news.KEYS[k] = keys[k]
    ow_enabled = [s for s in enabled if s in open_web.SOURCES]

    def emit(kind, payload):
        if kind == 'status':
            src, st, n = payload
            statuses[src] = dict(status=st, results=n)
            if job:
                job.source(src, st, results=n)
        elif kind == 'lead':
            leads.append(payload)
        elif kind == 'error':
            errors.append(payload)
            if job:
                job.source(payload['source'], 'Error', payload.get('error'))
    for s in open_web.SOURCES:
        if s not in ow_enabled:
            statuses[s] = dict(status='Skipped — disabled', results=0)
    if ow_enabled:
        with _lock:
            open_web.run(names, 'Individual' if individual else 'Corporate', emit, enabled=set(ow_enabled), cancel=cancel,
                         cooldown=_cooldown, cache=_cache)
    if 'Google via Serper (optional key)' in enabled:
        key = keys.get('Google via Serper (optional key)')
        src = 'Google via Serper (optional key)'
        if not key:
            statuses[src] = dict(status='Skipped — key not configured', results=0)
        else:
            n = 0
            try:
                for name in names[:2]:
                    if cancel and cancel.is_set():
                        break
                    for adverse in (False, True):
                        rows = google_optional.query(name, key, adverse)
                        for r in rows:
                            r['relevance'] = open_web.relevance(r, names)
                            leads.append(r)
                            n += 1
                statuses[src] = dict(status='Completed — limited coverage', results=n)
            except Exception as e:
                statuses[src] = dict(status='Unavailable', results=n)
                errors.append(dict(source=src, query=names[0], error=str(e)[:300]))
            if job:
                job.source(src, statuses[src]['status'], results=n)
    src = opensanctions.SOURCE
    if src in enabled:
        key = keys.get(src)
        if not key:
            statuses[src] = dict(status='Skipped — key not configured', results=0)
        else:
            n = 0
            try:
                for name in names[:2]:
                    if cancel and cancel.is_set():
                        break
                    for r in opensanctions.query(name, key, individual):
                        r['relevance'] = open_web.relevance(r, names)
                        leads.append(r)
                        n += 1
                statuses[src] = dict(status='Completed — limited coverage', results=n)
            except Exception as e:
                statuses[src] = dict(status='Unavailable', results=n)
                errors.append(dict(source=src, query=names[0], error=str(e)[:300]))
        if job:
            job.source(src, statuses[src]['status'], results=statuses[src]['results'])
    return dict(leads=leads, statuses=statuses, errors=errors)


def lead_to_finding(lead, candidate_name):
    topics, stage = classify(' '.join([lead.get('title', ''), lead.get('detail', '')]))
    src = lead.get('source', '')
    cat = CATALOGUE.get(src, ('Public source',))[0]
    host = urlsplit(lead.get('url', '')).hostname or ''
    return dict(
        title=lead.get('title'), publisher=host.removeprefix('www.'), url=lead.get('url'), published_at=lead.get('date'),
        date_type=lead.get('date_type'), retrieved_at=lead.get('accessed'), query=lead.get('query'), extract=(lead.get('detail') or '')[:1500],
        source=src, source_type={'News': 'News search', 'Adverse media': 'News search', 'Public information': 'Encyclopedia',
                                 'Search engine': 'Search result'}.get(cat, cat),
        verification='Search snippet only', topic=topics, legal_stage=stage,
        relevance=lead.get('relevance') or 'Other lead',
        analyst_comment='', provenance=[dict(source=src, query=lead.get('query'), retrieved_at=lead.get('accessed'))],
        candidate_name=candidate_name,
    )
