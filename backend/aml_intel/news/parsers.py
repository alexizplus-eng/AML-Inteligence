"""Parsers for verified official sources. Publication text is untrusted data: it is only read, never executed or obeyed.

OFAC Recent Actions (HTML)
  Listing  https://ofac.treasury.gov/recent-actions?page=N  — each notice: title link (/recent-actions/YYYYMMDD[_suffix]),
           a date ("December 10, 2026") and one official category link (/recent-actions/<category-slug>).
  Notice   https://ofac.treasury.gov/recent-actions/YYYYMMDD — title, "Release Date" MM/DD/YYYY, body with section
           headings such as "The following individuals have been added to OFAC's SDN List:" followed by entries.
Federal Register API (JSON) — documented at https://www.federalregister.gov/developers/documentation/api/v1
"""
import hashlib
import json
import re
from datetime import datetime
from html import unescape
from html.parser import HTMLParser
from urllib.parse import urljoin

from . import catalogue

OFAC_BASE = 'https://ofac.treasury.gov'
CATEGORY_SLUGS = {
    'sanctions-list-updates': 'Sanctions List Updates', 'general-licenses': 'General Licenses',
    'regulations-and-guidance': 'Regulations and Guidance', 'enforcement-actions': 'Enforcement Actions',
    'miscellaneous': 'Miscellaneous',
}
NOTICE_RE = re.compile(r'^(?:https://ofac\.treasury\.gov)?/recent-actions/(\d{8}(?:_[0-9A-Za-z]+)?)/?$')
DATE_LONG = re.compile(r'\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}), (\d{4})\b')
SKIP_TAGS = {'script', 'style', 'noscript', 'svg', 'template'}
BLOCK_TAGS = {'p', 'div', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'tr', 'br', 'section', 'article', 'header', 'footer', 'nav', 'aside', 'dt', 'dd', 'td', 'th', 'ul', 'ol', 'table', 'span'}


class _Tokens(HTMLParser):
    """Flatten HTML into ordered tokens: ('a', href, text), ('text', text), ('block', tag) and ('h', level) markers."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.tokens, self.skip, self.a = [], 0, None

    def handle_starttag(self, tag, attrs):
        if not self.skip:
            # Machine-readable dates (<time datetime>, Drupal/RDFa content="2026-12-11T…") are clearer than "11/12/2026".
            for k, v in attrs:
                if k in ('datetime', 'content') and v and re.match(r'^\d{4}-\d{2}-\d{2}(T|$)', v):
                    self.tokens.append(('text', v[:10]))
                    break
        if tag in SKIP_TAGS:
            self.skip += 1
        elif tag == 'a' and not self.skip:
            self.a = [dict(attrs).get('href') or '', '']
        elif tag in BLOCK_TAGS and tag != 'span' and not self.skip:
            self.tokens.append(('block', tag))

    def handle_endtag(self, tag):
        if tag in SKIP_TAGS and self.skip:
            self.skip -= 1
        elif tag == 'a' and self.a is not None:
            self.tokens.append(('a', self.a[0], ' '.join(self.a[1].split())))
            self.a = None
        elif tag in BLOCK_TAGS and tag != 'span' and not self.skip:
            self.tokens.append(('block', '/' + tag))

    def handle_data(self, data):
        if self.skip:
            return
        if self.a is not None:
            self.a[1] += data
        elif data.strip():
            self.tokens.append(('text', ' '.join(data.split())))


def _tokens(html):
    p = _Tokens()
    p.feed(html)
    p.close()
    return p.tokens


def _iso(m):
    return datetime.strptime(f'{m.group(1)} {int(m.group(2))} {m.group(3)}', '%B %d %Y').date().isoformat()


def parse_ofac_listing(html):
    """Return [{external_id, url, title, published, official_category}] in page order."""
    items, cur, seen = [], None, set()
    for t in _tokens(html):
        if t[0] == 'a':
            href, text = t[1], t[2]
            m = NOTICE_RE.match(href.split('?')[0].split('#')[0])
            if m and text and len(text) > 3:
                if m.group(1) in seen:
                    cur = None
                    continue
                seen.add(m.group(1))
                cur = dict(external_id=m.group(1), url=urljoin(OFAC_BASE, f'/recent-actions/{m.group(1)}'), title=text,
                           published=None, official_category=None)
                items.append(cur)
                continue
            slug = href.rstrip('/').rsplit('/', 1)[-1]
            if cur and slug in CATEGORY_SLUGS and href.rstrip('/').endswith('/recent-actions/' + slug) and not cur['official_category']:
                cur['official_category'] = CATEGORY_SLUGS[slug]
            elif cur and not cur['published']:
                d = DATE_LONG.search(text)
                if d:
                    cur['published'] = _iso(d)
        elif t[0] == 'text' and cur and not cur['published']:
            d = DATE_LONG.search(t[1])
            if d:
                cur['published'] = _iso(d)
    if not items:
        raise ValueError('No notices found on the OFAC Recent Actions page — the page layout may have changed.')
    return items


HEADING_RE = re.compile(r'^(the following .{5,200}:?|.{3,90}:)$', re.I)
END_MARKERS = re.compile(r'^(back to top|related|sign up for|was this page helpful|share this page|footer|office of foreign assets control\s*$)', re.I)


def parse_ofac_notice(html, url):
    """Return {title, release_date, sections:[{heading, entries:[...]}], body_lines, links} from a notice page."""
    toks = _tokens(html)
    lines, links, buf = [], [], []

    def flush():
        if buf:
            line = ' '.join(' '.join(buf).split())
            if line:
                lines.append(line)
            buf.clear()
    for t in toks:
        if t[0] == 'block':
            flush()
        elif t[0] == 'text':
            buf.append(t[1])
        elif t[0] == 'a':
            if t[2]:
                buf.append(t[2])
            if t[1] and not t[1].startswith(('#', 'mailto:', 'javascript:')):
                links.append(dict(text=t[2], url=urljoin(url, t[1])))
    flush()
    # Locate the notice: title line just before "Release Date", body after "Recent Actions Body" (or after the date).
    rd_idx = next((i for i, l in enumerate(lines) if l.lower().startswith('release date')), None)
    if rd_idx is None:
        raise ValueError('Notice page has no "Release Date" — the page layout may have changed.')
    m = re.search(r'(\d{2})/(\d{2})/(\d{4})', ' '.join(lines[rd_idx:rd_idx + 2]))
    release = f'{m.group(3)}-{m.group(1)}-{m.group(2)}' if m else None
    title = next((lines[i] for i in range(rd_idx - 1, max(-1, rd_idx - 6), -1)
                  if lines[i] and not lines[i].lower().startswith(('an official website', 'here', 'u.s. flag'))), '')
    start = next((i + 1 for i, l in enumerate(lines) if l.lower() == 'recent actions body'), None)
    if start is None:
        start = rd_idx + (2 if m and not re.search(r'\d{2}/\d{2}/\d{4}', lines[rd_idx]) else 1)
    body = []
    for l in lines[start:]:
        if END_MARKERS.match(l):
            break
        body.append(l)
    sections, cur = [], None
    for l in body:
        if HEADING_RE.match(l) and not l.isupper():
            cur = dict(heading=l.rstrip(':').strip(), entries=[])
            sections.append(cur)
        elif cur is not None:
            cur['entries'].append(l)
    body_links = [x for x in links if x['url'].startswith(('https://home.treasury.gov', 'https://ofac.treasury.gov/media',
                                                              'https://ofac.treasury.gov/faqs', 'https://www.federalregister.gov'))]
    return dict(title=title, release_date=release, sections=sections, body_lines=body, links=_unique(body_links)[:30])


def _unique(xs):
    out, seen = [], set()
    for x in xs:
        if x['url'] not in seen:
            seen.add(x['url'])
            out.append(x)
    return out


def ofac_content(listing_item, notice):
    """Normalised content of one notice version (what is hashed and stored)."""
    sections = notice.get('sections', []) if notice else []
    return dict(
        title=(notice or {}).get('title') or listing_item['title'],
        published=(notice or {}).get('release_date') or listing_item.get('published'),
        official_category=listing_item.get('official_category'),
        sections=sections, body_lines=(notice or {}).get('body_lines', []), links=(notice or {}).get('links', []),
        summary=summarise_sections(sections),
        dates=dict(published=(notice or {}).get('release_date') or listing_item.get('published'), effective=None,
                   consultation_closes=None, compliance_deadline=None),
        detail_fetched=notice is not None,
    )


def summarise_sections(sections):
    out = []
    for s in sections:
        entries = [e for e in s['entries'] if e.lower() != 'none']
        tagged = [e for e in entries if re.search(r'\[[A-Z0-9][A-Z0-9 _-]*\]', e)]   # SDN entries end with a programme tag
        n = len(tagged) if tagged else len(entries)
        out.append(f"{s['heading']}: {n if n else 'none'}")
    return out


def content_hash(content):
    core = dict(title=content.get('title'), published=content.get('published'), body=content.get('body_lines') or content.get('abstract'),
                effective=(content.get('dates') or {}).get('effective'), type=content.get('official_category'))
    return hashlib.sha256(json.dumps(core, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


# ------------------------------------------------------------------ Federal Register
FR_FIELDS = ['title', 'type', 'abstract', 'document_number', 'html_url', 'pdf_url', 'publication_date', 'effective_on',
             'comments_close_on', 'action', 'dates', 'correction_of']


def fedreg_url(per_page=20):
    q = '&'.join(f'fields[]={f}' for f in FR_FIELDS)
    return (f'https://www.federalregister.gov/api/v1/documents.json?conditions[agencies][]=foreign-assets-control-office'
            f'&order=newest&per_page={per_page}&{q}')


def parse_fedreg(text):
    data = json.loads(text)
    if 'results' not in data:
        raise ValueError('Federal Register response has no results list')
    items = []
    for r in data['results'] or []:
        if not r.get('document_number') or not r.get('title'):
            continue
        typ = r.get('type') or ''
        heads = [r.get('abstract') or '', r.get('action') or '']
        cats = catalogue.classify(r['title'], '', heads)
        if typ in ('Rule', 'Proposed Rule') and not set(cats) & {'general_licences'}:
            cats = sorted(set(cats) - {'other'} | {'policy'}, key=list(catalogue.CATEGORIES).index)
        content = dict(
            title=unescape(r['title']), published=r.get('publication_date'), official_category=typ,
            abstract=r.get('abstract') or '', action=r.get('action') or '', dates_text=r.get('dates') or '',
            sections=[], body_lines=[x for x in [r.get('action'), r.get('abstract'), r.get('dates')] if x],
            links=[x for x in [dict(text='Federal Register page', url=r.get('html_url')), dict(text='PDF', url=r.get('pdf_url'))] if x['url']],
            summary=[f'Document type: {typ}' + (' — proposal, not a binding rule' if typ == 'Proposed Rule' else '')],
            dates=dict(published=r.get('publication_date'), effective=r.get('effective_on'),
                       consultation_closes=r.get('comments_close_on'), compliance_deadline=None),
            correction_of=r.get('correction_of'), detail_fetched=True, categories=cats,
        )
        items.append(dict(external_id=r['document_number'], url=r.get('html_url') or '', title=content['title'],
                          published=r.get('publication_date'), official_category=typ, content=content))
    return items
