"""Evidence passages from PDF pages and web pages, with exact provenance, plus local BM25 retrieval.

Every passage keeps its source (document + page, or URL) so that any quote can be traced and re-checked.
Web pages are fetched only from URLs the analyst entered (or recorded case findings), over http(s), never
from private/loopback addresses, with size and time limits; scripts are never executed.
"""
import ipaddress
import math
import re
import socket
from html.parser import HTMLParser
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from ..identity.normalize import fold

STOP = set('a an the of and or to in on at for by with from is are was were be been being has have had this that these those it its as not no'
           ' must should shall will would can could may might need needs required require requires least most more than less over under above below'
           ' client customer candidate person company applicant minimum maximum min max any all'.split())


def tokens(text):
    return [t for t in re.findall(r'[a-z0-9]+', fold(text)) if t not in STOP and len(t) > 1]


def stem(t):
    for suf in ('ational', 'ations', 'ation', 'ments', 'ment', 'ness', 'ings', 'ing', 'ies', 'ied', 'ed', 'es', 'er', 'ly', 's', 'e'):
        if len(t) > len(suf) + 3 and t.endswith(suf):
            return t[: -len(suf)]
    return t


def split_sentences(text):
    text = re.sub(r'[ \t]+', ' ', text)
    parts = re.split(r'(?<=[.!?;])\s+|\n{1,}', text)
    return [p.strip() for p in parts if len(p.strip()) > 2]


def passages_from_pages(doc_id, filename, pages):
    out = []
    for p in pages:
        lines = [l.strip() for l in (p.get('text') or '').split('\n')]
        for i, line in enumerate(lines):
            if len(line) < 3:
                continue
            # A passage is a line plus its neighbours, so values split across lines are still found.
            ctx = ' '.join(x for x in lines[max(0, i - 1): i + 2] if x)
            out.append(dict(id=f'D{doc_id}P{p["page"]}L{i + 1}', kind='pdf', document_id=doc_id, document=filename, page=p['page'],
                            line=i + 1, text=line, context=ctx, neighbours=[x for x in (lines[i - 1] if i else '', lines[i + 1] if i + 1 < len(lines) else '') if x]))
    return out


class _Text(HTMLParser):
    SKIP = {'script', 'style', 'noscript', 'svg', 'nav', 'footer', 'header', 'form', 'iframe'}
    BLOCK = {'p', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'td', 'th', 'div', 'section', 'article', 'br', 'tr', 'dd', 'dt'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts, self.skip, self.title, self._in_title = [], 0, '', False

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skip += 1
        if tag == 'title':
            self._in_title = True
        if tag in self.BLOCK:
            self.parts.append('\n')

    def handle_endtag(self, tag):
        if tag in self.SKIP and self.skip:
            self.skip -= 1
        if tag == 'title':
            self._in_title = False
        if tag in self.BLOCK:
            self.parts.append('\n')

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        elif not self.skip:
            self.parts.append(data)


def html_to_text(raw: str):
    p = _Text()
    p.feed(raw)
    text = re.sub(r'\n\s*\n+', '\n', ''.join(p.parts))
    return ' '.join(p.title.split()), text


class _SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def check_url(url):
    u = urlsplit(url)
    if u.scheme not in ('http', 'https') or not u.hostname or u.username or u.password:
        raise ValueError('Only public http(s) addresses can be fetched')
    try:
        infos = socket.getaddrinfo(u.hostname, u.port or (443 if u.scheme == 'https' else 80))
    except socket.gaierror:
        raise ValueError('Host name could not be resolved')
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast or ip.is_unspecified:
            raise ValueError('Addresses on the local network are not fetched')


def fetch_web(url, max_bytes=3_000_000, opener=None):
    """Return (title, text, final_url, content_type). PDF responses are parsed with the isolated PDF reader."""
    check_url(url)
    req = Request(url, headers={'User-Agent': 'Mozilla/5.0 (AML-Intelligence/1.2 evidence check)', 'Accept': 'text/html,application/pdf,text/plain;q=0.8'})
    with (opener or build_opener(_SafeRedirect())).open(req, timeout=25) as r:
        ctype = (r.headers.get('Content-Type') or '').lower()
        raw = r.read(max_bytes + 1)
        final = r.geturl()
    if len(raw) > max_bytes:
        raw = raw[:max_bytes]
    if 'pdf' in ctype or raw[:5] == b'%PDF-':
        from ..ingestion import reader
        pages = reader.extract_pages(raw)
        return final.rsplit('/', 1)[-1], pages, final, 'pdf'
    charset = re.search(r'charset=([\w-]+)', ctype)
    text = raw.decode(charset.group(1) if charset else 'utf-8', errors='replace')
    if 'html' in ctype or '<html' in text[:2000].lower():
        title, body = html_to_text(text)
    else:
        title, body = '', text
    return title or urlsplit(final).hostname, body, final, 'html'


def fetch_html(url, max_bytes=3_000_000, opener=None):
    """Return (raw_html, text, final_url) for a public page — same safety checks as fetch_web."""
    check_url(url)
    req = Request(url, headers={'User-Agent': 'Mozilla/5.0 (AML-Intelligence source check)', 'Accept': 'text/html;q=0.9,*/*;q=0.5'})
    with (opener or build_opener(_SafeRedirect())).open(req, timeout=25) as r:
        ctype = (r.headers.get('Content-Type') or '').lower()
        raw = r.read(max_bytes)
        final = r.geturl()
    charset = re.search(r'charset=([\w-]+)', ctype)
    html = raw.decode(charset.group(1) if charset else 'utf-8', errors='replace')
    title, body = html_to_text(html)
    return html, body, final


def passages_from_web(index, url, title, text):
    out = []
    sents = split_sentences(text)
    for i, s in enumerate(sents):
        if len(s) < 15:
            continue
        ctx = ' '.join(sents[max(0, i - 1): i + 2])
        out.append(dict(id=f'W{index}S{i + 1}', kind='web', url=url, title=title, text=s[:600], context=ctx[:1200]))
    return out


class BM25:
    def __init__(self, passages, k1=1.4, b=0.75):
        self.p = passages
        self.docs = [[stem(t) for t in tokens(x['context'])] for x in passages]
        self.N = len(self.docs) or 1
        self.avg = sum(map(len, self.docs)) / self.N if self.docs else 1
        self.df = {}
        for d in self.docs:
            for t in set(d):
                self.df[t] = self.df.get(t, 0) + 1
        self.k1, self.b = k1, b

    def search(self, query, k=8, expand=()):
        q = [stem(t) for t in tokens(query)] + [stem(t) for t in expand]
        scores = []
        for i, d in enumerate(self.docs):
            s = 0.0
            for t in set(q):
                f = d.count(t)
                if not f:
                    continue
                idf = math.log(1 + (self.N - self.df[t] + 0.5) / (self.df[t] + 0.5))
                s += idf * f * (self.k1 + 1) / (f + self.k1 * (1 - self.b + self.b * len(d) / self.avg))
            if s > 0:
                scores.append((s, i))
        scores.sort(reverse=True)
        return [dict(self.p[i], score=round(s, 3)) for s, i in scores[:k]]


def verify_quote(quote, passage):
    """True when the quote occurs in the passage text (case/space-insensitive)."""
    norm = lambda x: ' '.join(fold(x).split())
    q = norm(quote)
    return bool(q) and len(q) >= 3 and q in norm(passage.get('context') or passage.get('text', ''))
