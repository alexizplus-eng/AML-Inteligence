"""Allow-listed HTTPS retrieval for official publication sources.

* Only hosts named in the source catalogue can be fetched; redirects are re-validated against the same allow-list.
* robots.txt is obeyed (RFC 9309): a page the publisher disallows for automated access is not fetched. A robots.txt
  that cannot be read because of a server or network error is treated as "disallow" until it can be read.
* Timeouts, a response size limit, and retries with exponential back-off on network errors, 429 and 5xx.
* Certificate verification is never disabled.
"""
import ipaddress
import re
import socket
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.parse import unquote, urlsplit
from urllib.request import HTTPRedirectHandler, HTTPSHandler, Request, build_opener

from .. import config
from ..screening.lists.tls import verified_context

USER_AGENT = f'AML-Intelligence/{config.VERSION} (internal compliance news monitor)'
RETRY_STATUS = {429, 500, 502, 503, 504}
ROBOTS_TTL = 24 * 3600
ROBOTS_ERROR_TTL = 60
_robots = {}
_robots_lock = threading.Lock()


class FetchError(RuntimeError):
    pass


class RobotsDisallowed(FetchError):
    pass


class BrowserCheck(FetchError):
    pass


# Markers of an interstitial check page. Cloudflare also adds a passive script (/cdn-cgi/challenge-platform/scripts/jsd/…) to
# ordinary pages, so the bare word "challenge-platform" is NOT a marker — only the challenge page's own elements are.
CHALLENGE = re.compile(rb'(cf_chl_opt|challenge-platform/h/|Enable JavaScript and cookies to continue|<title>Just a moment\.\.\.</title>|'
                       rb'Attention Required! \| Cloudflare|captcha-delivery|_Incapsula_Resource|Request unsuccessful\. Incapsula)', re.I)


def _challenge(raw, url):
    if CHALLENGE.search(raw[:60000]):
        raise BrowserCheck(f'The website answered {urlsplit(url).path or "/"} with an anti-bot browser check (e.g. Cloudflare). '
                           'The application does not bypass such checks — check this page manually')


def check(url, allowed_hosts):
    u = urlsplit(url)
    if u.scheme != 'https' or not u.hostname or u.username or u.password:
        raise FetchError(f'Refused: only https addresses on approved hosts can be fetched ({url[:80]})')
    host = u.hostname.lower()
    if host not in allowed_hosts:
        raise FetchError(f'Refused: {host} is not an approved host for this source')
    try:
        infos = socket.getaddrinfo(host, u.port or 443)
    except socket.gaierror as e:
        raise FetchError(f'Host name could not be resolved: {host}') from e
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast or ip.is_unspecified:
            raise FetchError('Refused: approved host resolved to a local network address')


class _Redirects(HTTPRedirectHandler):
    def __init__(self, allowed):
        self.allowed = allowed

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        newurl = upgrade(newurl, self.allowed)
        check(newurl, self.allowed)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def upgrade(url, allowed):
    """Some official sites redirect to plain http on the same host. Never follow that: ask for the same address over https."""
    u = urlsplit(url)
    if u.scheme == 'http' and (u.hostname or '').lower() in allowed and not u.port:
        return 'https' + url[4:]
    return url


def _open(url, allowed, accept, timeout, max_bytes):
    req = Request(url, headers={'User-Agent': USER_AGENT, 'Accept': accept})
    handlers = [_Redirects(allowed)]
    if urlsplit(url).hostname == 'www.finma.ch':
        # Use the Windows trust store for both robots.txt and RSS, including intermediate retrieval.
        handlers.append(HTTPSHandler(context=verified_context()))
    with build_opener(*handlers).open(req, timeout=timeout) as r:
        raw = r.read(max_bytes + 1)
        if len(raw) > max_bytes:
            raise FetchError(f'Response larger than {max_bytes // 1_000_000} MB — refused')
        return raw, (r.headers.get('Content-Type') or '').lower(), r.geturl()


def _decode(raw, ctype):
    charset = 'utf-8'
    if 'charset=' in ctype:
        charset = ctype.split('charset=')[-1].split(';')[0].strip() or 'utf-8'
    try:
        return raw.decode(charset, errors='replace')
    except LookupError:
        return raw.decode('utf-8', errors='replace')


PRODUCT_TOKEN = 'aml-intelligence'


class RobotsRules:
    """robots.txt per RFC 9309: the group naming our product token (else the * group) applies; within it the longest
    matching rule wins and a tie goes to allow; '*' matches any characters and a final '$' anchors the end."""

    def __init__(self, text):
        groups, agents, rules, in_rules = [], [], [], False
        for line in (text or '').splitlines():
            line = line.split('#', 1)[0].strip()
            if ':' not in line:
                continue
            key, val = (x.strip() for x in line.split(':', 1))
            key = key.lower()
            if key == 'user-agent':
                if in_rules:
                    groups.append((agents, rules))
                    agents, rules, in_rules = [], [], False
                agents.append(val.lower())
            elif key in ('allow', 'disallow'):
                if agents:
                    in_rules = True
                    if val:
                        rules.append((key == 'allow', val))
        if agents:
            groups.append((agents, rules))
        mine = [r for a, r in groups if any(x == PRODUCT_TOKEN for x in a)]
        star = [r for a, r in groups if '*' in a]
        self.rules = [x for r in (mine or star) for x in r]

    @staticmethod
    def _match(pattern, path):
        anchored = pattern.endswith('$')
        rx = '.*'.join(re.escape(unquote(p)) for p in (pattern[:-1] if anchored else pattern).split('*'))
        return re.match(rx + ('$' if anchored else ''), path) is not None

    def allows(self, url):
        u = urlsplit(url)
        path = unquote((u.path or '/') + (f'?{u.query}' if u.query else ''))
        if path == '/robots.txt':
            return True
        best = None
        for allow, pat in self.rules:
            if self._match(pat, path) and (best is None or len(pat) > len(best[1]) or (len(pat) == len(best[1]) and allow)):
                best = (allow, pat)
        return True if best is None else best[0]


def robots_allows(url, allowed, timeout=15):
    """True / False per robots.txt. Raises RobotsDisallowed-style FetchError if robots.txt is unreachable (RFC 9309 §2.3.1.4)."""
    u = urlsplit(url)
    host = u.hostname.lower()
    now = time.time()
    with _robots_lock:
        cached = _robots.get(host)
    # A transient network or certificate failure must not block a corrected connection for a day.
    ttl = ROBOTS_TTL if cached and cached[2] == 'parsed' else ROBOTS_ERROR_TTL
    if not cached or now - cached[0] >= ttl:
        rules, state = RobotsRules(''), 'parsed'
        try:
            raw, ctype, _ = _open(f'https://{host}/robots.txt', allowed, 'text/plain', timeout, 500_000)
            rules = RobotsRules('' if 'html' in ctype else _decode(raw, ctype))   # an HTML page is not a robots.txt
        except HTTPError as e:
            if not 400 <= e.code < 500:      # 4xx: no robots.txt (or not public) — everything allowed
                state = f'unreachable (HTTP {e.code})'
        except (URLError, TimeoutError, socket.timeout, ConnectionError, OSError) as e:
            state = f'unreachable ({getattr(e, "reason", e)})'
        cached = (now, rules, state)
        with _robots_lock:
            _robots[host] = cached
    _, rules, state = cached
    if state != 'parsed':
        raise FetchError(f'robots.txt of {host} could not be read ({state}) — not fetching until it can')
    return rules.allows(url)


def fetch_raw(url, allowed_hosts, accept='text/html', timeout=20, retries=3, backoff=2.0, max_bytes=5_000_000, sleep=time.sleep, robots=True):
    """Return (bytes, content_type, final_url). Raises FetchError with a readable message."""
    allowed = {h.lower() for h in allowed_hosts}
    check(url, allowed)
    if robots and not robots_allows(url, allowed):
        raise RobotsDisallowed(f'The publisher’s robots.txt disallows automated access to {urlsplit(url).path or "/"} — check this page manually')
    last = None
    for attempt in range(retries + 1):
        try:
            raw, ctype, final = _open(url, allowed, accept, timeout, max_bytes)
            if 'html' in ctype:
                _challenge(raw, url)
            return raw, ctype, final
        except FetchError:
            raise
        except HTTPError as e:
            try:
                _challenge(e.read(60000) if e.fp else b'', url)
            except BrowserCheck:
                raise
            except Exception:  # noqa: BLE001 — unreadable error body
                pass
            last = f'HTTP {e.code} from {urlsplit(url).hostname}'
            if e.code not in RETRY_STATUS:
                raise FetchError(last) from e
        except (URLError, TimeoutError, socket.timeout, ConnectionError, OSError) as e:
            last = f'Network error: {getattr(e, "reason", e)}'
        if attempt < retries:
            sleep(backoff * (2 ** attempt))
    raise FetchError(f'{last} (after {retries + 1} attempts)')


def get(url, allowed_hosts, accept='text/html', **kw):
    """Return (text, final_url)."""
    raw, ctype, final = fetch_raw(url, allowed_hosts, accept, **kw)
    return _decode(raw, ctype), final
