"""Generic readers for regulator channels and the deterministic enrichment of every notice.

Readers:   RSS 2.0 / Atom feeds · HTML listing pages (links matching a per-source pattern, with the nearest date)
Enrichment (explainable, no AI): document type + binding status · topic tags · reference · dates with the quoted sentence
and its location · watchlist hits · possible impact on configured entities · priority from editable rules.

Rules that protect against over-reading a publication:
* A consultation, draft or proposal can never be labelled a binding rule.
* Effective dates, consultation closing dates and compliance deadlines are taken only from explicit wording in the
  publication's own text, with the sentence kept as evidence. Nothing is ever inferred from the publication date.
"""
import html as htmlmod
import re
from datetime import date, datetime
from email.utils import parsedate_to_datetime
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree as ET

from . import authorities as A
from .parsers import DATE_LONG, _tokens

# ------------------------------------------------------------------ dates
MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec'
DATE_PATTERNS = [
    (re.compile(rf'\b(\d{{1,2}})(?:st|nd|rd|th)?\s+(?:of\s+)?({MONTHS})\.?,?\s+(\d{{4}})\b', re.I), 'dmy'),
    (re.compile(rf'\b({MONTHS})\.?\s+(\d{{1,2}})(?:st|nd|rd|th)?,?\s+(\d{{4}})\b', re.I), 'mdy'),
    (re.compile(r'\b(\d{4})-(\d{2})-(\d{2})\b'), 'iso'),
    (re.compile(r'\b(\d{1,2})[./-](\d{1,2})[./-](\d{4})\b'), 'num'),
]
_MONTH_NUM = {m.lower()[:3]: i for i, m in enumerate(['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], 1)}


def parse_date(text, order=None):
    """First unambiguous date in text → ISO string, or None. Numeric dd/mm vs mm/dd is accepted only when unambiguous,
    or when the source's own format is known (order='dmy' or 'mdy', verified on the publisher's page)."""
    best = None
    text = (text or '').replace('_', ' ')
    for rx, kind in DATE_PATTERNS:
        m = rx.search(text)
        if not m:
            continue
        try:
            if kind == 'dmy':
                d = date(int(m.group(3)), _MONTH_NUM[m.group(2).lower()[:3]], int(m.group(1)))
            elif kind == 'mdy':
                d = date(int(m.group(3)), _MONTH_NUM[m.group(1).lower()[:3]], int(m.group(2)))
            elif kind == 'iso':
                d = date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
            else:
                a, b = int(m.group(1)), int(m.group(2))
                if a > 12 >= b or (order == 'dmy' and a <= 31 and b <= 12):
                    d = date(int(m.group(3)), b, a)
                elif b > 12 >= a or (order == 'mdy' and a <= 12 and b <= 31):
                    d = date(int(m.group(3)), a, b)
                else:
                    continue        # 03/04/2026 could be 3 April or 4 March — never guess
        except ValueError:
            continue
        if best is None or m.start() < best[0]:
            best = (m.start(), d.isoformat())
    return best[1] if best else None


_D = rf'(?:\d{{1,2}}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:{MONTHS})\.?,?\s+\d{{4}}|(?:{MONTHS})\.?\s+\d{{1,2}}(?:st|nd|rd|th)?,?\s+\d{{4}}|\d{{4}}-\d{{2}}-\d{{2}}|\d{{1,2}}[./]\d{{1,2}}[./]\d{{4}})'
DATE_RULES = {
    'consultation_closes': [
        rf'\b(?:comments?|responses?|submissions?|feedback|views|representations|input)\b[^.;]{{0,140}}?\b(?:by|before|until|no later than|not later than|on or before|deadline(?: is| of)?)\s*:?\s*(?:the\s+)?(?:close of business(?: on)?\s+)?({_D})',
        rf'\bconsultation (?:period )?(?:closes|ends|will close|deadline)[^.;]{{0,40}}?({_D})',
        rf'\bdeadline for (?:submitting |the submission of )?(?:comments|responses|submissions)[^.;]{{0,30}}?({_D})',
    ],
    'effective': [
        rf'\b(?:effective|comes? into (?:force|effect|operation)|enters? into force|entered into force|shall apply|will apply|would apply|applies|applicable|commenc(?:es|ement)|takes? effect)\b[^.;]{{0,50}}?\b(?:from|on|as of|as from|with effect from)\s+(?:the\s+)?({_D})',
        rf'\bwith effect from\s+(?:the\s+)?({_D})',
    ],
    'compliance_deadline': [
        rf'\b(?:must|shall|are required to|is required to|are requested to|should)\b[^.;]{{0,160}}?\b(?:by|before|no later than|not later than|on or before)\s+(?:the\s+)?({_D})',
        rf'\b(?:deadline|due date)\b[^.;]{{0,60}}?\b(?:is|of|extended to|until)\s+(?:the\s+)?({_D})',
        rf'\bextension of (?:the )?deadline\b[^.;]{{0,160}}?\b(?:to|until)\s+(?:the\s+)?({_D})',
    ],
}
_DATE_RX = {k: [re.compile(p, re.I) for p in v] for k, v in DATE_RULES.items()}
COMMENT_RX = re.compile(r'\b(comments?|responses?|submissions? of (?:comments|views)|feedback|consultation|views on)\b', re.I)


def extract_dates(blocks):
    """blocks: [(location, text)]. Returns {field: {value, quote, location}} for explicit statements only; missing fields are absent."""
    out = {}
    for field, rxs in _DATE_RX.items():
        for loc, text in blocks:
            if not text:
                continue
            for rx in rxs:
                for m in rx.finditer(text):
                    val = parse_date(m.group(1))
                    if not val:
                        continue
                    s = max(text.rfind('.', 0, m.start()), text.rfind('\n', 0, m.start()), m.start() - 200) + 1
                    ends = [x for x in (text.find('.', m.end()), text.find('\n', m.end())) if x != -1]
                    e = min(ends) if ends else m.end() + 40
                    quote = ' '.join(text[max(0, s):e + (1 if e < len(text) and text[e:e + 1] == '.' else 0)].split())[:300]
                    if field != 'consultation_closes' and COMMENT_RX.search(quote):
                        continue            # a sentence about sending comments is never an effective date or compliance deadline
                    out[field] = dict(value=val, quote=quote, location=loc)
                    break
                if field in out:
                    break
            if field in out:
                break
    return out


# ------------------------------------------------------------------ document type, binding, tags, reference
CONSULT_RX = re.compile(r'\b(consultation|consultative|consulting|draft|exposure draft|proposed|proposal|request for (?:comments|proposals|input)|'
                        r'call for (?:comments|input|evidence)|discussion paper|white paper|public comment|invitation to comment)\b', re.I)
TYPE_RULES = [
    ('Enforcement', r'\b(fine[sd]?|administrative (?:fine|penalt\w*)|penalt\w*|sanctioned|sanctions? imposed|settlement|disciplinary|debar\w*|reprimand|'
                    r'enforcement action|prosecut\w*|convict\w*|cease and desist|infringement|decision (?:of|by) the (?:board|commission) .{0,40}(?:breach|non-?compliance)|'
                    r'non-?compliance with)\b'),
    ('Licence change', r'\b(withdrawal of (?:the )?(?:authori[sz]ation|licen[cs]e)|licen[cs]e[sd]? (?:has been |was |is )?(?:withdrawn|revoked|suspended|surrendered|cancell?ed|terminated|renounced|granted|issued)|'
                       r'(?:revocation|suspension|surrender|cancell?ation|termination|renunciation) of (?:the )?(?:licen[cs]e|authori[sz]ation|registration)|'
                       r'\blicenses? (?:digital|four|new|\w+ new)|grants? .{0,40}licen[cs]es?|struck off|removed from the register|new licen[cs]ees?)'),
    ('Warning', r'\b(warning|warns?|alert|scam|unauthori[sz]ed|unlicen[sc]ed|unregistered|clone[sd]?|impersonat\w*|fraudulent(?:ly)?|beware|caution the public)\b'),
    ('Circular', r'(\bcircular\b|^C\d{3,4}\b|\bindustry (?:update|communication)\b|\bcircular letter\b)'),
    ('Final rule', r'\b((?:publication|issu(?:ance|ed)|adoption|adopted|enact\w*|gazett\w*|commencement|coming into force|amend\w*|new)\b.{0,50}\b'
                   r'(?:regulations?|rules?|directive|conduct standard|joint standard|act|law|statutory instrument|notice \d+ of \d{4})|'
                   r'^(?:the )?[A-Z][\w ,()-]{3,80} (?:Regulations|Rules|Act),? \d{4}$|\bpolicy statement\b|\bfinal rule\b)'),
    ('Guidance', r'\b(guidance|guideline|guide\b|q\s?&\s?a|questions and answers|faqs?|handbook|code of (?:practice|conduct)|advisory|practice note|information note)\b'),
]
TYPE_RX = [(t, re.compile(p, re.I | re.M)) for t, p in TYPE_RULES]
STRONG_SECTION = {'Consultation', 'Enforcement', 'Warning', 'Circular', 'Guidance', 'Licence change', 'Final rule'}


def classify(title, section_type=None, feed_categories=(), text=''):
    """Return (doc_type, binding_label, reason). Consultation is decided first so a proposal is never shown as binding."""
    hay = f'{title}'
    cats = [c for c in feed_categories or []]
    if section_type == 'Consultation' or CONSULT_RX.search(hay) or any(re.search(r'consult', c, re.I) for c in cats):
        why = 'section is a consultation channel' if section_type == 'Consultation' else \
            f'title says “{CONSULT_RX.search(hay).group(0)}”' if CONSULT_RX.search(hay) else 'publisher category is consultation'
        return 'Consultation', A.BINDING['Consultation'], why
    for t, rx in TYPE_RX:
        m = rx.search(hay)
        if m:
            if t == 'Final rule' and section_type not in (None, 'Final rule', 'Circular', 'Announcement'):
                continue
            return t, A.BINDING[t], f'title says “{m.group(0)[:60]}”'
    if section_type in STRONG_SECTION:
        return section_type, A.BINDING[section_type], f'published in the publisher’s “{section_type}” section'
    for c in cats:
        if c in ('Warning Notice', 'Investor Alert'):
            return 'Warning', A.BINDING['Warning'], f'publisher category “{c}”'
    return 'Announcement', A.BINDING['Announcement'], 'no rule-type wording found — treated as an announcement'


TAGS = {
    'AML/CFT': r'\b(aml|cft|anti-money laundering|money laundering|terrorist financing|financing of terrorism|fatf|moneyval|amla|due diligence|kyc|'
               r'know your customer|beneficial own\w*|suspicious (?:transaction|activity)|proliferation financing|high-risk (?:third )?countr\w*|high-risk and other monitored)\b',
    'Capital': r'\b(capital (?:requirement|adequacy|base)\w*|own funds|liquidity|prudential|minimum capital|solvency|ifr|ifd)\b',
    'Client money': r'\b(client (?:money|funds|assets)|safeguard\w*|segregat\w*|investor compensation fund|icf)\b',
    'Leverage': r'\b(leverage|margin (?:requirement|close-?out|call)s?|negative balance)\b',
    'Trading restrictions': r'\b(product intervention|prohibit\w*|restriction on|ban(?:ned)? on|binary options?|cfds?|contracts? for difference|suspension of trading)\b',
    'Marketing': r'\b(marketing|advertis\w*|promotion\w*|social media|finfluencer\w*|inducement\w*|bonus(?:es)?|marketing communications?)\b',
    'Affiliates': r'\b(affiliate\w*|introducing brokers?|tied agents?|referr\w*)\b',
    'Reporting': r'\b(reporting|regulatory returns?|submission of|submit\w*|xbrl|emir|mifir|filing|annual returns?|audited (?:accounts|financial statements))\b',
    'Governance': r'\b(governance|board of directors|compliance function|key function|fit and proper|internal controls?|risk management|outsourc\w*)\b',
    'Complaints': r'\b(complaints?|ombuds\w*|dispute resolution|redress)\b',
    'Licensing': r'\b(licen[cs]\w*|authori[sz]ation|registration|passport\w*|cross-border|third countr\w*|renunciation)\b',
}
TAG_RX = {k: re.compile(v, re.I) for k, v in TAGS.items()}


def tags_for(text):
    out = []
    for k, rx in TAG_RX.items():
        m = rx.search(text or '')
        if m:
            out.append(dict(tag=k, term=m.group(0)))
    return out


REF_RULES = [
    r'\b(C\d{3,4})\b',
    r'\b(GOS Advisory [\d-]+)\b',
    r'\b((?:FAIS |General )?Notice \d+ of \d{4})\b',
    r'\b((?:Conduct|Joint) Standard \d+ of \d{4}(?: \(\w+\))?)\b',
    r'\b(FSC/[A-Z]{2,4}/[\d-]+)\b',
    r'\bCircular (?:Letter )?(?:No\.?|Number)?\s*:?\s*([A-Z]{0,4}[\s/-]?\d{1,4}(?:[/-]\d{2,4})?)\b',
    r'\b(?:Ref(?:erence)?\.?|Our ref)\s*[:#]?\s*([A-Z0-9][A-Z0-9/.\-]{2,30})',
]
REF_RX = [re.compile(p) for p in REF_RULES]


def reference_for(blocks):
    for loc, text in blocks:
        for rx in REF_RX:
            m = rx.search(text or '')
            if m:
                return dict(value=m.group(1).strip(), location=loc)
    return None


# ------------------------------------------------------------------ readers
def _text(html_fragment):
    t = re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', html_fragment or '', flags=re.S | re.I)
    t = re.sub(r'<br\s*/?>|</p>|</li>|</h\d>', '\n', t, flags=re.I)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'[ \t]+', ' ', htmlmod.unescape(t)).strip()


def parse_feed(xml_text):
    """RSS 2.0 or Atom → [{external_id, url, title, published, categories, summary}]. DTDs/entities are refused."""
    if isinstance(xml_text, bytes):
        xml_text = xml_text.decode('utf-8', errors='replace')
    if re.search(r'<!DOCTYPE|<!ENTITY', xml_text[:5000], re.I):
        raise ValueError('Feed contains a DTD or entity declarations — refused for safety')
    try:
        root = ET.fromstring(xml_text.encode('utf-8'))
    except ET.ParseError:
        root = ET.fromstring(repair_xml(xml_text).encode('utf-8'))   # publisher feed has a stray character: repair, never execute
    ns = {'atom': 'http://www.w3.org/2005/Atom', 'content': 'http://purl.org/rss/1.0/modules/content/'}
    items = []
    for it in root.iter('item'):
        link = (it.findtext('link') or '').strip()
        guid = (it.findtext('guid') or link).strip()
        pub = it.findtext('pubDate')
        try:
            published = parsedate_to_datetime(pub).date().isoformat() if pub else None
        except (TypeError, ValueError):
            published = parse_date(pub or '')
        body = it.findtext('content:encoded', namespaces=ns) or it.findtext('description') or ''
        items.append(dict(external_id=guid or link, url=link, title=' '.join(htmlmod.unescape(it.findtext('title') or '').split()),
                          published=published, categories=[(c.text or '').strip() for c in it.findall('category') if c.text],
                          summary=_text(body)[:6000]))
    for e in root.findall('atom:entry', ns):
        link_el = e.find("atom:link[@rel='alternate']", ns) or e.find('atom:link', ns)
        link = link_el.get('href') if link_el is not None else ''
        upd = e.findtext('atom:published', namespaces=ns) or e.findtext('atom:updated', namespaces=ns) or ''
        items.append(dict(external_id=e.findtext('atom:id', namespaces=ns) or link, url=link,
                          title=' '.join(htmlmod.unescape(e.findtext('atom:title', namespaces=ns) or '').split()),
                          published=upd[:10] if re.match(r'\d{4}-\d{2}-\d{2}', upd) else parse_date(upd),
                          categories=[c.get('term') for c in e.findall('atom:category', ns) if c.get('term')],
                          summary=_text(e.findtext('atom:summary', namespaces=ns) or e.findtext('atom:content', namespaces=ns) or '')[:6000]))
    if not items and root.tag not in ('rss', '{http://www.w3.org/2005/Atom}feed'):
        raise ValueError('Not an RSS or Atom feed')
    return [i for i in items if i['url'] and i['title']]


_XML_BAD = re.compile('[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]')
_BARE_AMP = re.compile(r'&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)')
_HTML_ENTITY = re.compile(r'&([a-zA-Z][a-zA-Z0-9]{1,10});')


def repair_xml(text):
    """Fix the usual defects of CMS feeds: control characters, bare ampersands and HTML-only entities (&nbsp; …)."""
    text = _XML_BAD.sub(' ', text)

    def ent(m):
        name = m.group(1)
        if name in ('amp', 'lt', 'gt', 'quot', 'apos'):
            return m.group(0)
        ch = htmlmod.unescape(m.group(0))
        return f'&#{ord(ch)};' if len(ch) == 1 else ' '
    text = _HTML_ENTITY.sub(ent, text)
    return _BARE_AMP.sub('&amp;', text)


DATEISH = re.compile(r'^\s*(\d{1,4}[./-]\d{1,2}[./-]\d{1,4})(\s*[-–]?\s*\d{1,2}:\d{2})?\s*$')
GENERIC_TITLES = re.compile(r'^(download|read more|more|view|pdf|click here|here|details|open|\d+(\.\d+)?\s?(kb|mb))$', re.I)


def parse_listing(html, base_url, link_pattern, max_items=40, scope=None, title_with_row=False, take='first', date_order=None):
    """Links matching link_pattern, each with a title (link text, or preceding text if the link text is generic) and its date.

    Dates are matched to items by row (table row, list item, article) when the page has rows; otherwise by layout — if the
    first date appears before the first item the page puts dates before titles, else after them.
    """
    if scope:
        m = re.search(scope[0], html, re.I | re.S)
        if m:
            end = re.search(scope[1], html[m.end():], re.I | re.S) if len(scope) > 1 and scope[1] else None
            html = html[m.start():m.end() + end.start()] if end else html[m.start():]
    rx = re.compile(link_pattern, re.I)
    events, items, seen = [], [], set()
    row_texts = {}
    last_text, chrome, row = '', 0, None
    rows_seen = 0
    for t in _tokens(html):
        if t[0] == 'block':
            tag = t[1]
            if tag in ('nav', 'header', 'footer', 'aside'):
                chrome += 1
            elif tag in ('/nav', '/header', '/footer', '/aside') and chrome:
                chrome -= 1
            elif tag in ('tr', 'li', 'article', 'dt'):
                rows_seen += 1
                row = rows_seen
            elif tag in ('/tr', '/li', '/article', '/dd'):
                row = None
            continue
        if chrome:
            continue
        if t[0] == 'text':
            d = parse_date(t[1], date_order)
            if d:
                events.append(('date', d, row))
            elif row is not None and len(t[1]) > 2 and not DATEISH.match(t[1]):
                row_texts.setdefault(row, []).append(t[1])
            if len(t[1]) > 6:
                last_text = t[1]
            continue
        href, text = t[1].strip(), t[2]
        if not href or href.startswith(('#', 'mailto:', 'javascript:', 'tel:')):
            continue
        full = urljoin(base_url, href).split('#')[0]
        u = urlsplit(full)
        path = u.path + (('?' + u.query) if u.query else '')
        if u.hostname != urlsplit(base_url).hostname or not rx.search(path) or full.rstrip('/') == base_url.rstrip('/'):
            d = parse_date(text, date_order)
            if d:
                events.append(('date', d, row))
            continue
        title = text if text and not GENERIC_TITLES.match(text) and len(text) >= 6 else last_text
        title = ' '.join((title or '').split())
        if not title or len(title) < 6 or full in seen:
            continue
        seen.add(full)
        items.append(dict(external_id=path, url=full, title=title[:300], published=parse_date(title, date_order), categories=[], summary='', _row=row))
        events.append(('item', len(items) - 1, row))
        if take == 'first' and len(items) >= max_items:
            break
    if not items:
        raise ValueError('No publications found on this page — the page layout may have changed or the page is empty.')
    first_item = next(i for i, e in enumerate(events) if e[0] == 'item')
    dates_before = any(e[0] == 'date' for e in events[:first_item])
    for pos, e in enumerate(events):
        if e[0] != 'item':
            continue
        it = items[e[1]]
        if it['published']:
            continue
        if it['_row'] is not None:
            same = [x[1] for x in events if x[0] == 'date' and x[2] == it['_row']]
            if same:
                it['published'] = same[0]
                continue
        if dates_before:
            prev = [x for x in events[:pos] if x[0] in ('date', 'item')]
            for x in reversed(prev):
                if x[0] == 'item':
                    break
                it['published'] = x[1]
                break
        else:
            for x in events[pos + 1:]:
                if x[0] == 'item':
                    break
                if x[0] == 'date':
                    it['published'] = x[1]
                    break
    if take == 'last':                      # libraries listed oldest → newest: keep the newest entries
        items = items[-max_items:]
    for it in items:
        r = it.pop('_row', None)
        extra = [x for x in row_texts.get(r, []) if x != it['title'] and not GENERIC_TITLES.match(x)] if r is not None else []
        if extra:
            it['summary'] = ' — '.join(extra)[:600]
            if title_with_row:
                it['title'] = f'{it["title"]} — {extra[0]}'[:300]
    return items


def parse_rows(html, base_url, item_regex, max_items=40, take='first', date_order=None):
    """Lists whose rows open documents through a script handler instead of a link (e.g. Power Pages tables).
    item_regex must define named groups 'title' and 'href' (and optionally 'date'). Only the publisher's own document links are used."""
    out, seen = [], set()
    for m in re.finditer(item_regex, html, re.I | re.S):
        title = ' '.join(htmlmod.unescape(m.group('title')).split())
        href = htmlmod.unescape(m.group('href'))
        full = urljoin(base_url, href)
        if not title or full in seen or urlsplit(full).hostname != urlsplit(base_url).hostname:
            continue
        seen.add(full)
        d = parse_date(m.group('date'), date_order) if 'date' in m.groupdict() and m.group('date') else parse_date(title, date_order)
        u = urlsplit(full)
        out.append(dict(external_id=u.path + (('?' + u.query) if u.query else ''), url=full, title=title[:300], published=d, categories=[], summary=''))
    if not out:
        raise ValueError('No publications found on this page — the page layout may have changed or the page is empty.')
    return out[-max_items:] if take == 'last' else out[:max_items]


def page_text(html):
    """Main readable text of a detail page as lines."""
    toks = _tokens(html)
    lines, buf = [], []
    for t in toks:
        if t[0] == 'block':
            if buf:
                lines.append(' '.join(buf)); buf = []
        elif t[0] in ('text', 'a') and (t[-1] if t[0] == 'a' else t[1]):
            buf.append(t[-1] if t[0] == 'a' else t[1])
    if buf:
        lines.append(' '.join(buf))
    return [l for l in (' '.join(x.split()) for x in lines) if len(l) > 2]


# ------------------------------------------------------------------ watchlists, impact, priority
def watch_hits(text, watchlists):
    hits = []
    for w in watchlists or []:
        for term in w.get('terms', []):
            if term and re.search(r'(?<!\w)' + re.escape(term) + r'(?!\w)', text or '', re.I):
                hits.append(dict(name=w['name'], kind=w.get('kind', 'theme'), term=term))
                break
    return hits


def _terms(s):
    return [t.strip() for t in re.split(r'[,;/]| and ', s or '') if len(t.strip()) >= 3]


def impact(authority_key, doc_type, text, entities):
    """Possible impact on configured entities, each with the reasons. Applicability always starts Unconfirmed."""
    auth = A.AUTHORITIES.get(authority_key, {})
    out = []
    for e in entities or []:
        basis, named = [], False
        if e.get('name') and re.search(re.escape(e['name'].split('(')[0].strip()), text or '', re.I):
            basis.append(f'The publication names “{e["name"]}”.')
            named = True
        reg = (e.get('regulator') or '').casefold()
        same_reg = bool(reg) and any(a in reg or reg in a for a in auth.get('aliases', []) + [auth.get('short', '').casefold()])
        same_jur = bool(e.get('jurisdiction')) and e['jurisdiction'].casefold() == (auth.get('jurisdiction') or '').casefold()
        if same_reg:
            basis.append(f'Published by {auth.get("short")}, the regulator recorded for this entity.')
        elif same_jur and authority_key != 'ofac':
            basis.append(f'Published by the authority of {auth.get("jurisdiction")}, the entity’s jurisdiction (regulator field: “{e.get("regulator") or "not set"}”).')
        for field, label in (('licence_type', 'licence type'), ('services', 'service'), ('client_types', 'client type')):
            hit = [t for t in _terms(e.get(field)) if any(re.search(r'(?<!\w)' + re.escape(v) + r'(?!\w)', text or '', re.I)
                                                       for v in {t, t[:-1] if t.lower().endswith('s') and len(t) > 3 else t, t + 's'})]
            if hit and (same_reg or same_jur or named):
                basis.append(f'Mentions {label} “{hit[0]}”.')
        relevant_type = doc_type in ('Final rule', 'Circular', 'Consultation', 'Guidance')
        if named or ((same_reg or same_jur) and (relevant_type or len(basis) > 1)):
            certainty = 'named' if named else 'same regulator' if same_reg else 'same jurisdiction'
            out.append(dict(entity=e['name'], certainty=certainty, basis=basis, applicability='Unconfirmed', suggested=True))
    return out


RULE_FIELDS = ('doc_types', 'categories', 'tags', 'authorities')


def default_rules():
    return [
        dict(priority='Critical', entity_named=True, reason='One of our entities is named in the publication — immediate review.'),
        dict(priority='Critical', doc_types=['Final rule', 'Circular'], tags=['AML/CFT', 'Client money', 'Leverage', 'Capital'], entity_match=True,
             reason='Binding rule or circular from our regulator on a core prudential/conduct topic.'),
        dict(priority='High', categories=['additions', 'removals', 'amendments'], reason='Sanctions list changed: customers or counterparties could now match.'),
        dict(priority='High', categories=['policy'], reason='OFAC regulation, executive order or determination may change what is permitted.'),
        dict(priority='High', doc_types=['Final rule', 'Circular'], entity_match=True, reason='Binding rule or circular from one of our regulators.'),
        dict(priority='High', doc_types=['Enforcement'], watchlist=True, reason='Enforcement involving a watched firm or theme.'),
        dict(priority='Medium', doc_types=['Consultation'], entity_match=True, reason='Consultation by one of our regulators — assess and consider responding before it closes.'),
        dict(priority='Medium', doc_types=['Final rule', 'Circular', 'Consultation', 'Guidance', 'General licence', 'Enforcement'],
             reason='Rule, guidance or enforcement — assess or monitor.'),
        dict(priority='Medium', watchlist=True, reason='Matches a watchlist.'),
        dict(priority='Informational', reason='General awareness.'),
    ]


def rule_matches(rule, ctx):
    if rule.get('doc_types') and ctx['doc_type'] not in rule['doc_types']:
        return False
    if rule.get('categories') and not set(rule['categories']) & set(ctx['categories']):
        return False
    if rule.get('tags') and not set(rule['tags']) & {t['tag'] for t in ctx['tags']}:
        return False
    if rule.get('authorities') and ctx['authority'] not in rule['authorities']:
        return False
    if rule.get('entity_match') and not ctx['impact']:
        return False
    if rule.get('entity_named') and not any(i['certainty'] == 'named' for i in ctx['impact']):
        return False
    if rule.get('watchlist') and not ctx['watch']:
        return False
    return True


def prioritise(rules, ctx):
    from .catalogue import PRIORITY_MEANING
    for n, r in enumerate(rules, 1):
        if rule_matches(r, ctx):
            conds = []
            if r.get('doc_types'):
                conds.append(f'type {ctx["doc_type"]}')
            if r.get('categories'):
                conds.append('category ' + ', '.join(sorted(set(r['categories']) & set(ctx['categories']))))
            if r.get('tags'):
                conds.append('topic ' + ', '.join(sorted(set(r['tags']) & {t['tag'] for t in ctx['tags']})))
            if r.get('entity_match') or r.get('entity_named'):
                conds.append('entity ' + ', '.join(i['entity'] for i in ctx['impact']))
            if r.get('watchlist'):
                conds.append('watchlist ' + ', '.join(w['name'] for w in ctx['watch']))
            return r['priority'], f'Rule {n} → {r["priority"]} ({PRIORITY_MEANING[r["priority"]]}){": " + "; ".join(conds) if conds else ""}. {r.get("reason", "")}'
    return 'Informational', 'No rule matched → Informational.'


def validate_rules(rules):
    from .catalogue import PRIORITIES
    clean = []
    for r in rules or []:
        p = r.get('priority')
        if p not in PRIORITIES:
            raise ValueError(f'Unknown priority “{p}”')
        c = dict(priority=p, reason=' '.join(str(r.get('reason', '')).split())[:300])
        if not c['reason']:
            raise ValueError('Every rule needs a reason — it is shown to the analyst.')
        for f in RULE_FIELDS:
            v = [str(x) for x in (r.get(f) or []) if str(x).strip()]
            if v:
                c[f] = v
        for f in ('entity_match', 'entity_named', 'watchlist'):
            if r.get(f):
                c[f] = True
        clean.append(c)
    if not clean:
        raise ValueError('Keep at least one rule.')
    return clean


OFAC_TYPE = [('additions', 'Sanctions list update'), ('removals', 'Sanctions list update'), ('amendments', 'Sanctions list update'),
             ('general_licences', 'General licence'), ('policy', 'Final rule'), ('enforcement', 'Enforcement'), ('guidance', 'Guidance'),
             ('faqs', 'Guidance'), ('advisories', 'Guidance')]


def ofac_doc_type(categories, official_category=''):
    if official_category == 'Proposed Rule':
        return 'Consultation', A.BINDING['Consultation'], 'Federal Register document type “Proposed Rule”'
    for c, t in OFAC_TYPE:
        if c in categories:
            return t, A.BINDING[t], f'OFAC category “{c}”'
    return 'Announcement', A.BINDING['Announcement'], 'no OFAC category requiring action'
