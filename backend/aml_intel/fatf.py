"""FATF Monitoring: official FATF listing status, daily checks, listing changes and the application's own country risk scores.

Two kinds of information are kept apart everywhere (database, API and screen):

* Official FATF information — which jurisdictions are under increased monitoring ("grey list") or subject to a call for
  action ("black list"), the measures FATF calls for, and the date FATF published each statement. It is read from the
  public statements on www.fatf-gafi.org (robots.txt obeyed, https only, allow-listed host).
* The application's country risk score (0-100, higher = higher risk). It is calculated by this application with the
  published, versioned methodology below. It is NOT a FATF rating and must never be presented as one.

The date of a check (when this application looked) is always stored separately from the date FATF published the
information. A failed check never looks like "no changes": the daily summary says the result is unknown.
"""
import json
import re
import threading
from functools import wraps
from datetime import date, datetime, timedelta, timezone
from html import unescape
from html.parser import HTMLParser
from urllib.parse import urljoin

from .identity import countries
from .news import fetch, manual

HOSTS = ['www.fatf-gafi.org']
TOPIC_URL = 'https://www.fatf-gafi.org/en/topics/high-risk-and-other-monitored-jurisdictions.html'
METHODOLOGY_VERSION = '1.1'
STALE_DAYS = 7               # FATF status not verified for longer than this is shown as outdated
FACTOR_STALE_DAYS = 365      # team-entered factors older than this are shown as outdated
RECHECK_HOURS = 24           # daily
RETRY_HOURS = 2              # after a failed check
BLOCKED_RETRY_HOURS = 24     # after the website answered with a browser check (not bypassed): ask again tomorrow
IMPORT_MAX_BYTES = 15_000_000
STATEMENT_STALE_DAYS = 150   # FATF meets in February, June and October: an older statement may miss a later plenary

# Automatic second route when fatf-gafi.org blocks automated access: FinCEN (U.S. Treasury) publishes the outcome of every FATF
# plenary as a news release on the same day — additions to and removals from the grey list, and the black list with its measures.
# robots.txt of www.fincen.gov allows all paths (read 12 December 2026).
FINCEN_HOSTS = ['www.fincen.gov']
FINCEN_LIST = 'https://www.fincen.gov/news/news-releases'
FINCEN_LINK = re.compile(r'/news/news-releases/[^"\'#?]*(financial-action-task-force|fatf)[^"\'#?]*$', re.I)

# Verified starting point: the FATF statements of 30 October 2026, read on www.fatf-gafi.org on 14 December 2026 while this version
# was built (cross-checked with FinCEN's release of 30 October 2026). Used only when nothing has been verified on this computer yet and
# fatf-gafi.org cannot be read; FinCEN releases then bring it up to date. Replaced by any successful direct read of the FATF statements.
STARTING_POINT = dict(
    published='2026-10-30', verified='2026-12-14',
    grey_url='https://www.fatf-gafi.org/en/publications/High-risk-and-other-monitored-jurisdictions/increased-monitoring-october-2026.html',
    black_url='https://www.fatf-gafi.org/en/publications/High-risk-and-other-monitored-jurisdictions/call-for-action-october-2026.html',
    grey=['AO', 'BO', 'BA', 'CM', 'HT', 'IQ', 'KE', 'KW', 'LA', 'LB', 'NP', 'PG', 'SS', 'SY', 'VE', 'VN', 'VG', 'YE'],
    removed=['BG', 'CI', 'CD', 'MC'],
    black={'KP': 'countermeasures', 'IR': 'countermeasures', 'MM': 'enhanced due diligence'},
)
MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']

STATUS_LABEL = {
    'black': 'Black list — call for action',
    'grey': 'Grey list — increased monitoring',
    'removed': 'Removed from a FATF list',
    'not_listed': 'Not on a FATF list',
    'unknown': 'Not yet verified',
}

# FATF spellings that the general country table does not know.
ALIASES = {
    'lao pdr': 'LA', "lao people's democratic republic": 'LA', 'virgin islands (uk)': 'VG', 'british virgin islands': 'VG',
    "democratic people's republic of korea": 'KP', 'dprk': 'KP', 'democratic republic of the congo': 'CD', 'drc': 'CD',
    "cote d'ivoire": 'CI', "côte d'ivoire": 'CI', 'türkiye': 'TR', 'turkiye': 'TR', 'burma': 'MM', 'syrian arab republic': 'SY',
    'viet nam': 'VN', 'north korea': 'KP', "cote d’ivoire": 'CI', 'lao pdr (laos)': 'LA', 'laos': 'LA', 'the bahamas': 'BS', 'republic of korea': 'KR', 'the democratic republic of the congo': 'CD',
}

# ------------------------------------------------------------------ methodology (the application's own — not FATF's)
FACTORS = {
    'eu_high_risk': dict(label='EU list of high-risk third countries', values={'yes': 15, 'no': 0},
                         help='Whether the country is on the European Commission’s list of high-risk third countries (Delegated Regulation (EU) 2016/1675, as amended). Enter the date of the version you checked.'),
    'sanctions_programme': dict(label='Sanctions programmes against the country', values={'comprehensive': 20, 'targeted': 10, 'none': 0},
                                help='Comprehensive (country-wide) or targeted UN / EU / UK / OFAC sanctions programmes. Enter the source you checked.'),
    'team_adjustment': dict(label='Team adjustment', values=None, min=-10, max=20,
                            help='A documented adjustment by the compliance team (−10 to +20), e.g. from the national risk assessment or other evidence. A reason is required.'),
}
REQUIRED_FACTORS = ['eu_high_risk', 'sanctions_programme']
POINTS = dict(base=20, black_countermeasures=60, black_edd=50, black_other=60, grey=30, removed_recent=10)
BANDS = [(70, 'Very high'), (50, 'High'), (30, 'Medium'), (0, 'Lower')]

METHODOLOGY = dict(
    version=METHODOLOGY_VERSION,
    title='Country risk score — application methodology',
    not_fatf='This score is calculated by AML Intelligence. It is not issued, endorsed or reviewed by FATF. FATF publishes '
             'listing decisions only; it does not publish numeric country risk scores.',
    scale='0–100. A higher score means higher risk. The score supports — and never replaces — the team’s own risk assessment.',
    components=[
        dict(key='base', label='Baseline for every country', points=POINTS['base'],
             why='Every country starts above zero so that a country with no information never looks low risk.'),
        dict(key='black_countermeasures', label='FATF black list — countermeasures', points=POINTS['black_countermeasures'], official_input=True),
        dict(key='black_edd', label='FATF black list — enhanced due diligence', points=POINTS['black_edd'], official_input=True),
        dict(key='grey', label='FATF grey list — increased monitoring', points=POINTS['grey'], official_input=True),
        dict(key='removed_recent', label='Removed from a FATF list in the last 12 months', points=POINTS['removed_recent'], official_input=True,
             why='Recent removal is shown and weighted for 12 months; it ends automatically and the change is explained.'),
        dict(key='mutual_evaluation', label='FATF mutual evaluation ratings (2022 Methodology) — weakness index ÷ 5', points='0 to +20',
             official_input=True, why='From FATF’s consolidated assessment ratings file. Countries not yet assessed under the 2022 Methodology '
                                      'get no points here — that is not a sign of low risk.'),
        dict(key='eu_high_risk', label=FACTORS['eu_high_risk']['label'], points=15, team_input=True),
        dict(key='sanctions_programme', label=FACTORS['sanctions_programme']['label'], points='comprehensive 20 · targeted 10 · none 0', team_input=True),
        dict(key='team_adjustment', label='Team adjustment (documented reason)', points='−10 to +20', team_input=True),
    ],
    cap='The total is limited to 0–100.',
    bands=[dict(min=m, label=l) for m, l in BANDS],
    completeness=('A score is “Not fully assessed” while any team factor is missing, a team factor is older than '
                  f'{FACTOR_STALE_DAYS} days, or the FATF status has not been verified in the last {STALE_DAYS} days. '
                  'A country that is not on a FATF list is not treated as low risk: its band is withheld until it is fully assessed.'),
    sources='FATF statements: “Jurisdictions under Increased Monitoring” and “High-Risk Jurisdictions subject to a Call for Action”, '
            'read from www.fatf-gafi.org. Team factors: entered by the team with their source and date.',
)


class FatfError(Exception):
    pass


class IncompleteStatement(FatfError):
    """A partially read statement must not alter an established list."""


def _validate_replacement(old, links, grey, black):
    # Check each statement against the last accepted version, or the bundled
    # snapshot on first use. Absence from the HTML is not evidence of removal.
    for kind, parsed, other in (('grey', grey, black), ('black', black, grey)):
        if parsed is None:
            continue
        prior = {code for code, row in old.items() if row['status'] == kind}
        newest = max((old[code]['published'] or '' for code in prior), default='')
        if not prior:
            prior = set(STARTING_POINT[kind])
            newest = STARTING_POINT['published']
        published = links[kind].get('published')
        if not published or published < newest:
            raise IncompleteStatement(f'The {kind} statement has no date or is older than the one already recorded. Nothing was updated.')
        listed = set(parsed['listed'])
        moved = set(other['listed']) if other else set()
        named = set(parsed.get('removed', ()))
        missing = prior - listed - moved - named
        if not listed or missing or listed & (named | moved) or (published == newest and prior - listed):
            raise IncompleteStatement(f'The {kind} statement appears incomplete or inconsistent. '
                                      f'{len(prior - listed)} previously listed jurisdictions missing. '
                                      'Verify both complete statements before updating. Nothing was updated.')
        if kind == 'black' and any(v not in ('countermeasures', 'enhanced due diligence') for v in parsed['listed'].values()):
            raise IncompleteStatement('Black-list measures could not be verified. Nothing was updated.')


BLOCKED_MESSAGE = ('fatf-gafi.org answered the automatic check with an anti-bot browser check. The application does not get around such '
                   'checks. Open the FATF statements in your browser, save them, and use “Import saved FATF pages”.')


def to_code(name):
    s = unescape(name or '').strip().strip(':*').strip()
    s = s.replace('’', "'").replace('‘', "'")
    if not s or len(s) > 70:
        return None
    low = re.sub(r'\s+', ' ', s.lower())
    if low.startswith('the ') and low[4:] in ALIASES:
        return ALIASES[low[4:]]
    if low in ALIASES:
        return ALIASES[low]
    code = countries.to_code(s)
    if code:
        return code
    m = re.match(r'^(.*?)\s*\(([^)]+)\)\s*$', s)
    if m:
        for part in (m.group(1), m.group(2)):
            p = part.strip().lower()
            if p in ALIASES:
                return ALIASES[p]
            c = countries.to_code(part.strip())
            if c:
                return c
    return None


def country_name(code):
    return countries.NAMES.get(code, code)


# ------------------------------------------------------------------ parsing the official pages
class _Lines(HTMLParser):
    """Split a page into text lines at block boundaries; scripts, styles, navigation, header and footer are skipped."""
    BLOCK = {'p', 'div', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'br', 'tr', 'td', 'th', 'section', 'article', 'ul', 'ol', 'dt', 'dd', 'strong', 'b'}
    SKIP = {'script', 'style', 'nav', 'header', 'footer', 'noscript', 'template', 'svg', 'select'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lines, self.buf, self.skip, self.links = [], [], 0, []

    def flush(self):
        t = re.sub(r'\s+', ' ', ''.join(self.buf)).strip()
        if t:
            self.lines.append(t)
        self.buf = []

    def handle_starttag(self, tag, attrs):
        if tag in self.SKIP:
            self.skip += 1
        elif tag in self.BLOCK:
            self.flush()
        if tag == 'a':
            href = dict(attrs).get('href')
            if href:
                self.links.append(href)

    def handle_endtag(self, tag):
        if tag in self.SKIP:
            self.skip = max(0, self.skip - 1)
        elif tag in self.BLOCK:
            self.flush()

    def handle_data(self, data):
        if not self.skip:
            self.buf.append(data)

    def close(self):
        super().close()
        self.flush()


def _lines(html):
    p = _Lines()
    p.feed(html or '')
    p.close()
    return p.lines, p.links


def statement_links(html, base=TOPIC_URL):
    """Latest grey-list and black-list statement addresses linked from the FATF topic page."""
    _, links = _lines(html)
    found = {}
    for href in links:
        m = re.search(r'/High-risk-and-other-monitored-jurisdictions/(increased-monitoring|call-for-action)-([a-z]+)-(\d{4})\.html$', href, re.I)
        if not m or m.group(2).lower() not in MONTHS:
            continue
        kind = 'grey' if m.group(1).lower() == 'increased-monitoring' else 'black'
        key = (int(m.group(3)), MONTHS.index(m.group(2).lower()) + 1)
        url = urljoin(base, href)
        if not url.startswith('https://www.fatf-gafi.org/'):
            continue
        if kind not in found or key > found[kind][0]:
            found[kind] = (key, url, f'{m.group(2).capitalize()} {m.group(3)}')
    return {k: dict(url=v[1], period=v[2]) for k, v in found.items()}


def publication_date(lines):
    for ln in lines[:80]:
        m = re.search(r'Paris,\s*(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})', ln)
        if m and m.group(2).lower() in MONTHS:
            return date(int(m.group(3)), MONTHS.index(m.group(2).lower()) + 1, int(m.group(1))).isoformat()
    return None


def _country_line(ln):
    return to_code(ln) if len(ln) <= 70 else None


def parse_grey(html=None, lines=None):
    """Jurisdictions under increased monitoring. Returns published date, listed codes and codes the statement names as removed."""
    if lines is None:
        lines, _ = _lines(html)
    listed, removed, names, in_removed = [], [], {}, False
    for ln in lines:
        low = ln.lower()
        if len(ln) <= 250 and ('no longer subject to' in low or 'jurisdictions no longer' in low):
            in_removed = True
            continue
        code = _country_line(ln)
        if code:
            names.setdefault(code, ln.strip(':* '))
            target = removed if in_removed else listed
            if code not in target:
                target.append(code)
    listed = [c for c in listed if c not in removed]
    return dict(published=publication_date(lines), listed=listed, removed=removed, names=names)


def parse_black(html=None, lines=None):
    """High-risk jurisdictions subject to a call for action, each with the measures FATF calls for."""
    if lines is None:
        lines, _ = _lines(html)
    listed, names, section = {}, {}, None
    for ln in lines:
        low = ln.lower().replace('counter-measures', 'countermeasures')
        if len(ln) <= 250 and ('jurisdiction' in low or 'the fatf calls' in low) and 'call' in low:
            if 'enhanced due diligence' in low and ('not countermeasures' in low or 'countermeasures' not in low):
                section = 'enhanced due diligence'
                continue
            if 'countermeasures' in low:
                section = 'countermeasures'
                continue
        code = _country_line(ln)
        if code and code not in listed:
            listed[code] = section or 'not identified'
            names[code] = ln.strip(':* ')
    return dict(published=publication_date(lines), listed=listed, names=names)


# ------------------------------------------------------------------ FinCEN releases (second automatic route)
def _names(fragment):
    """'Bulgaria, Cote d'Ivoire, Democratic Republic of the Congo, and Monaco' → codes. Unknown names raise (never guessed)."""
    frag = re.sub(r'\s*\((?:DPRK|the DPRK|“DPRK”)\)', '', fragment)
    parts = [p.strip(' .;:') for p in re.split(r',\s*(?:and\s+)?|\s+and\s+', frag) if p.strip(' .;:')]
    out = []
    for p in parts:
        code = to_code(p) or to_code(re.sub(r'^the\s+', '', p, flags=re.I))
        if not code:
            raise FatfError(f'FinCEN release: “{p[:60]}” was not recognised as a country — nothing was updated.')
        out.append(code)
    return out


def fincen_links(html, base=FINCEN_LIST):
    _, links = _lines(html)
    out = []
    for href in links:
        url = urljoin(base, href)
        if url.startswith('https://www.fincen.gov/') and FINCEN_LINK.search(url) and url not in out:
            out.append(url)
    return out


def parse_fincen(html):
    """FATF plenary outcome as reported by FinCEN. Returns date (FATF's decision date), added, removed, black {code: measures} or
    None, and whether the grey-list part was stated. Raises FatfError when the release cannot be read with confidence."""
    lines, _ = _lines(html)
    text = re.sub(r'\s+', ' ', ' '.join(lines)).replace('’', "'")
    if 'increased monitoring' not in text.lower():
        raise FatfError('The FinCEN release does not mention the FATF list of jurisdictions under increased monitoring.')
    m = re.search(r'On ([A-Z][a-z]+ \d{1,2}, \d{4}),? the FATF', text)
    if not m:
        raise FatfError('The FinCEN release does not state the FATF decision date — nothing was updated.')
    when = datetime.strptime(m.group(1), '%B %d, %Y').date().isoformat()
    added, removed, stated = [], [], False
    for mm in re.finditer(r'the FATF added (.+?) to (?:its|the) list of Jurisdictions Under Increased Monitoring', text, re.I):
        added += _names(mm.group(1)); stated = True
    for mm in re.finditer(r'the FATF removed (.+?) from (?:its|the) list of Jurisdictions Under Increased Monitoring', text, re.I):
        removed += _names(mm.group(1)); stated = True
    if re.search(r'(no (?:jurisdictions|countries) (?:were|was) (?:added|removed)|did not (?:add|remove) any)', text, re.I):
        stated = True
    black = None
    bm = re.search(r'\bwith ((?:(?!\bwith\b)[^.;])+?) subject to (?:a )?calls? for action', text, re.I)
    if bm:
        codes = _names(bm.group(1))
        black = {}
        for code in codes:
            names = {country_name(code).lower(), {'MM': 'burma', 'KP': 'dprk'}.get(code, '~')}
            edd = any(n in sent.lower() and 'enhanced due diligence' in sent.lower() and 'not countermeasures' in sent.lower().replace('-', '')
                      for sent in re.split(r'(?<=[.;])\s+', text) for n in names)
            black[code] = 'enhanced due diligence' if edd else 'countermeasures'
    return dict(date=when, added=added, removed=removed, black=black, grey_stated=stated)


# ------------------------------------------------------------------ scoring
def _days_since(iso, today):
    if not iso:
        return None
    try:
        d = date.fromisoformat(iso[:10])
    except ValueError:
        return None
    return (today - d).days


def band(score):
    for m, label in BANDS:
        if score >= m:
            return label
    return 'Lower'


def components(code, st, factors, last_success, today, rating=None):
    """Score parts for one country. ``st``: fatf_status row or None. ``factors``: {factor: row}. Returns (score, comps, flags)."""
    comps = [dict(key='base', label='Baseline for every country', points=POINTS['base'], kind='method',
                  detail='Applied to every country so that missing information never looks like low risk.')]
    missing, outdated = [], []
    if not last_success:
        missing.append('FATF status (no successful check yet)')
        comps.append(dict(key='fatf', label='FATF status not yet verified', points=0, kind='official', detail='Run a FATF check.'))
    else:
        age = _days_since(last_success, today)
        if age is not None and age > STALE_DAYS:
            outdated.append(f'FATF status last verified {age} days ago')
        status = st['status'] if st else 'not_listed'
        src = dict(source=st['source_url'] if st else None, as_of=st['published'] if st else None)
        if status == 'black':
            key = {'countermeasures': 'black_countermeasures', 'enhanced due diligence': 'black_edd'}.get(st['measures'], 'black_other')
            comps.append(dict(key='fatf', label=f'FATF black list — {st["measures"]}', points=POINTS[key], kind='official', **src))
        elif status == 'grey':
            comps.append(dict(key='fatf', label='FATF grey list — increased monitoring', points=POINTS['grey'], kind='official', **src))
        elif status == 'removed':
            days = _days_since(st['published'], today)
            recent = days is not None and days <= 365
            comps.append(dict(key='fatf', label=('Removed from a FATF list within the last 12 months' if recent else 'Removed from a FATF list more than 12 months ago'),
                              points=POINTS['removed_recent'] if recent else 0, kind='official', **src))
        else:
            comps.append(dict(key='fatf', label='Not on a FATF list', points=0, kind='official',
                              detail='Not being listed by FATF does not by itself mean low risk.', source=TOPIC_URL, as_of=None))
    if rating is not None:
        from .fatf_ratings import weakness
        idx = weakness(rating)
        if idx is not None:
            comps.append(dict(key='mutual_evaluation', points=round(idx / 5), kind='official', source=rating.get('link'), as_of=rating.get('report_date'),
                              label=f'FATF mutual evaluation ratings ({rating["report_type"]} {rating["report_date"]}) — weakness index {idx}/100',
                              detail='Ratings are FATF’s; the index and points are the application’s calculation.'))
    for key, meta in FACTORS.items():
        f = factors.get(key)
        if not f:
            if key in REQUIRED_FACTORS:
                missing.append(meta['label'])
            continue
        if meta['values'] is not None:
            pts = meta['values'].get(f['value'], 0)
            label = f'{meta["label"]}: {f["value"]}'
        else:
            try:
                pts = max(meta['min'], min(meta['max'], int(f['value'])))
            except (TypeError, ValueError):
                pts = 0
            label = f'{meta["label"]}: {pts:+d}'
        age = _days_since(f['as_of'], today)
        if age is not None and age > FACTOR_STALE_DAYS:
            outdated.append(f'{meta["label"]} dated {f["as_of"]}')
        comps.append(dict(key=key, label=label, points=pts, kind='team', source=f['source'], as_of=f['as_of'], detail=f['reason'] or ''))
    score = max(0, min(100, sum(c['points'] for c in comps)))
    complete = not missing and not outdated
    return score, comps, dict(missing=missing, outdated=outdated, complete=complete,
                              band=band(score) if complete else 'Not fully assessed', indicative_band=band(score))


def explain(old, new):
    """Readable reason for a score change, from the previous and current components."""
    o = {c['key']: c for c in old}
    n = {c['key']: c for c in new}
    parts = []
    for k in list(dict.fromkeys(list(o) + list(n))):
        a, b = o.get(k), n.get(k)
        if a and b and (a['label'], a['points']) == (b['label'], b['points']):
            continue
        if a and b:
            parts.append(f'{a["label"]} ({a["points"]:+d}) → {b["label"]} ({b["points"]:+d})')
        elif b:
            parts.append(f'Added: {b["label"]} ({b["points"]:+d})')
        else:
            parts.append(f'Removed: {a["label"]} ({a["points"]:+d})')
    return '; '.join(parts) or 'Recalculated'


# ------------------------------------------------------------------ service
def _synchronised(method):
    @wraps(method)
    def wrapped(self, *args, **kwargs):
        with self._update_lock:
            return method(self, *args, **kwargs)
    return wrapped


class FatfMonitor:
    def __init__(self, db, fetcher=None, news=None, today=None):
        self.db = db
        self.fetcher = fetcher or fetch.get
        self.news = news
        self._today = today
        self._update_lock = threading.RLock()
        self._pending_change_ids = []
        from .fatf_ratings import Ratings
        self.ratings = Ratings(db, timestamp=self._timestamp,
                               on_change=lambda actor='analyst', reason_hint=None: self.recompute(actor=actor, reason_hint=reason_hint))

    def _utcnow(self):
        """Use one UTC clock for timestamps, daily summaries and retry intervals."""
        if self._today is None:
            return datetime.now(timezone.utc)
        day = self._today() if callable(self._today) else self._today
        return datetime.combine(day, datetime.min.time(), tzinfo=timezone.utc)

    def _timestamp(self):
        return self._utcnow().isoformat(timespec='seconds')

    def today(self):
        return self._utcnow().date()

    # ---------------------------------------------------------- reading
    def last_check(self, ok_only=False):
        sql = 'SELECT * FROM fatf_checks' + (" WHERE status='ok'" if ok_only else '') + ' ORDER BY id DESC LIMIT 1'
        r = self.db.one(sql)
        if not r:
            return None
        d = dict(r)
        d['detail'] = json.loads(d['detail'] or '{}')
        return d

    def due(self):
        last = self.last_check()
        ok = self.last_check(ok_only=True)
        nowdt = self._utcnow()
        if ok and nowdt - datetime.fromisoformat(ok['started_at']) < timedelta(hours=RECHECK_HOURS):
            return False
        if last and last['status'] != 'ok':
            wait = BLOCKED_RETRY_HOURS if last['detail'].get('blocked') else RETRY_HOURS
            if nowdt - datetime.fromisoformat(last['started_at']) < timedelta(hours=wait):
                return False
        return True

    def _statuses(self):
        return {r['code']: dict(r) for r in self.db.query('SELECT * FROM fatf_status')}

    def _factors(self):
        out = {}
        for r in self.db.query('SELECT * FROM country_factors'):
            out.setdefault(r['code'], {})[r['factor']] = dict(r)
        return out

    # ---------------------------------------------------------- the daily check
    @_synchronised
    def check(self, actor='analyst'):
        started = self._timestamp()
        with self.db.tx() as c:
            cid = c.execute("INSERT INTO fatf_checks(started_at,status,detail) VALUES(?,?,?)", (started, 'running', '{}')).lastrowid
        detail = dict(pages=[], errors=[])
        try:
            topic, _ = self.fetcher(TOPIC_URL, HOSTS, accept='text/html')
            detail['pages'].append(TOPIC_URL)
            links = statement_links(topic)
            if 'grey' not in links or 'black' not in links:
                raise FatfError('The FATF page no longer links to both statements in the expected format — check the FATF website manually.')
            pages = {}
            for kind in ('grey', 'black'):
                html, final = self.fetcher(links[kind]['url'], HOSTS, accept='text/html')
                detail['pages'].append(links[kind]['url'])
                pages[kind] = (html, final or links[kind]['url'])
            grey = parse_grey(pages['grey'][0])
            black = parse_black(pages['black'][0])
            if not grey['listed'] or not black['listed']:
                raise FatfError('A FATF statement was read but no jurisdictions were recognised (page layout may have changed) — nothing was updated.')
            for kind, parsed in (('grey', grey), ('black', black)):
                links[kind]['published'] = parsed['published']
            result = self._apply(links, grey, black, started)
            detail.update(statements=links, grey=len(grey['listed']), black=len(black['listed']), **result)
            status = 'ok'
        except IncompleteStatement as e:
            detail['errors'].append(str(e))
            status = 'failed'
        except fetch.BrowserCheck:
            detail['blocked'] = True
            detail['fatf_direct'] = 'fatf-gafi.org answered with an anti-bot browser check (not bypassed)'
            status = 'failed'
        except Exception as e:  # noqa: BLE001 — recorded; a failed check must never look like "no changes"
            detail['fatf_direct'] = str(e)[:300]
            status = 'failed'
        if status == 'failed' and not detail['errors']:  # unreadable site, not a conflicting snapshot
            try:
                detail.update(self._via_fincen(started))
                status = detail.pop('_status')
            except Exception as e:  # noqa: BLE001
                detail['errors'].append(f'fatf-gafi.org: {detail.get("fatf_direct")}. FinCEN (second source): {str(e)[:300]}')
        with self.db.tx() as c:
            c.execute('UPDATE fatf_checks SET finished_at=?, status=?, detail=? WHERE id=?', (self._timestamp(), status, json.dumps(detail), cid))
            self.db.audit('fatf.check', None, dict(status=status, changes=detail.get('changes', 0), baseline=detail.get('baseline', False),
                                                  grey=detail.get('grey'), black=detail.get('black')), actor=actor, conn=c)
        if status == 'ok':
            self.recompute(actor=actor)
        else:
            self.recompute(actor=actor, reason_hint='FATF check failed')
        return dict(id=cid, status=status, **detail)

    def _via_fincen(self, started):
        """Bring the lists up to date from FinCEN's report of the latest FATF plenary. Returns detail fields (with _status)."""
        out = dict(method='fincen', pages=[], notes=[])
        candidates = []
        for suffix in ('', '?page=1', '?page=2'):
            html, _ = self.fetcher(FINCEN_LIST + suffix, FINCEN_HOSTS, accept='text/html')
            out['pages'].append(FINCEN_LIST + suffix)
            candidates += [u for u in fincen_links(html) if u not in candidates]
            if candidates:
                break
        if not candidates:
            raise FatfError('No FinCEN release about the FATF lists was found on the first pages of FinCEN news releases.')
        releases = []
        for url in candidates[:3]:
            html, final = self.fetcher(url, FINCEN_HOSTS, accept='text/html')
            out['pages'].append(url)
            try:
                releases.append(dict(parse_fincen(html), url=url))
            except FatfError as e:
                out['notes'].append(f'{url}: {e}')
        if not releases:
            raise FatfError('The FinCEN releases about FATF could not be read with confidence — nothing was updated.')
        rel = max(releases, key=lambda r: r['date'])
        if not self._statuses():                     # nothing verified on this computer yet: the documented starting point
            sp = STARTING_POINT
            links = dict(grey=dict(url=sp['grey_url'], published=sp['published']), black=dict(url=sp['black_url'], published=sp['published']))
            self._apply(links, dict(listed=list(sp['grey']), removed=list(sp['removed'])), dict(listed=dict(sp['black'])), started,
                        how=f'FATF statement of {sp["published"]}, read on www.fatf-gafi.org on {sp["verified"]} (starting point built into the application)')
            out['notes'].append(f'Starting point: the FATF statements of {sp["published"]} (verified on fatf-gafi.org on {sp["verified"]}).')
            out['baseline'] = True
        statuses = self._statuses()
        current = max([st['published'] or '' for st in statuses.values() if st['status'] in ('grey', 'black')] or [''])
        how = f'FATF decision of {rel["date"]} as reported by FinCEN (U.S. Treasury)'
        out['statements'] = dict(grey=dict(url=rel['url'], published=rel['date'], period=rel['date']),
                                 black=dict(url=rel['url'], published=rel['date'], period=rel['date']), reported_by='FinCEN (U.S. Treasury)')
        out['changes'], out['changes_detail'] = 0, None
        if rel['date'] > current:
            grey_now = [c for c, st in statuses.items() if st['status'] == 'grey']
            grey = None
            if rel['grey_stated']:
                grey = dict(listed=[c for c in grey_now if c not in rel['removed']] + [c for c in rel['added'] if c not in grey_now],
                            removed=list(rel['removed']))
            black = dict(listed=rel['black']) if rel['black'] else None
            links = dict(grey=dict(url=rel['url'], published=rel['date']), black=dict(url=rel['url'], published=rel['date']))
            res = self._apply(links, grey, black, started, how=how)
            out['changes'] = res['changes']
            if grey is None:
                out['notes'].append('The FinCEN release does not state grey-list additions or removals — the grey list was not confirmed.')
        with self.db.tx() as c:                       # confirmed current: the latest report is the one already applied
            c.execute('UPDATE fatf_status SET verified_at=?', (started,))
        out['grey'] = sum(1 for st in self._statuses().values() if st['status'] == 'grey')
        out['black'] = sum(1 for st in self._statuses().values() if st['status'] == 'black')
        out['_status'] = 'ok' if (rel['grey_stated'] or rel['date'] <= current) and (rel['black'] or rel['date'] <= current) else 'partial'
        return out

    def _apply(self, links, grey, black, checked_at, how='FATF statement read by the application'):
        """Apply statement(s). ``grey`` or ``black`` may be None (only the other statement was imported): that list is kept as it is."""
        old = self._statuses()
        _validate_replacement(old, links, grey, black)
        baseline = not old
        new = {}
        if grey is None:
            grey = dict(listed=[c for c, o in old.items() if o['status'] == 'grey'], removed=[])
            links = dict(links, grey=dict(url=None, published=None))
            keep_grey = {c: o for c, o in old.items() if o['status'] == 'grey'}
        else:
            keep_grey = None
        if black is None:
            black = dict(listed={c: o['measures'] for c, o in old.items() if o['status'] == 'black'})
            links = dict(links, black=dict(url=None, published=None))
            keep_black = {c: o for c, o in old.items() if o['status'] == 'black'}
        else:
            keep_black = None
        for code in grey['listed']:
            new[code] = (dict(keep_grey[code]) if keep_grey else
                         dict(status='grey', measures='increased monitoring', published=links['grey']['published'], source_url=links['grey']['url']))
        for code, measures in black['listed'].items():
            new[code] = (dict(keep_black[code]) if keep_black else
                         dict(status='black', measures=measures, published=links['black']['published'], source_url=links['black']['url']))
        kept = set(keep_grey or {}) | set(keep_black or {})
        changes = []

        def add(code, change, o, n, published, url, summary):
            changes.append(dict(code=code, change=change, old_status=o, new_status=n, published=published, source_url=url, summary=summary))

        gp, bp, gu, bu = links['grey']['published'], links['black']['published'], links['grey']['url'], links['black']['url']
        if not baseline:
            for code, n in new.items():
                o = old.get(code)
                ostat = o['status'] if o else 'not_listed'
                name = country_name(code)
                if ostat in ('not_listed', 'removed'):
                    add(code, 'added_black' if n['status'] == 'black' else 'added_grey', ostat, n['status'], n['published'], n['source_url'],
                        f'{name} added to the FATF {"black list (call for action — " + n["measures"] + ")" if n["status"] == "black" else "grey list (jurisdictions under increased monitoring)"}.')
                elif ostat != n['status']:
                    add(code, 'moved_to_black' if n['status'] == 'black' else 'moved_to_grey', ostat, n['status'], n['published'], n['source_url'],
                        f'{name} moved from the FATF {ostat} list to the {n["status"]} list.')
                elif n['status'] == 'black' and o['measures'] != n['measures']:
                    add(code, 'measures_changed', 'black', 'black', n['published'], n['source_url'],
                        f'FATF measures for {name} changed from {o["measures"]} to {n["measures"]}.')
            for code, o in old.items():
                if o['status'] in ('grey', 'black') and code not in new:
                    named = code in grey['removed']
                    published, url = (gp, gu) if o['status'] == 'grey' else (bp, bu)
                    add(code, f'removed_{o["status"]}', o['status'], 'removed', published, url,
                        f'{country_name(code)} is no longer on the FATF {o["status"]} list.' +
                        ('' if named or o['status'] == 'black' else ' The statement does not name it as removed — verify on the FATF website.'))
        # Removals that the grey-list statement itself names ("no longer subject to increased monitoring").
        recorded = {(r['code'], r['published']) for r in self.db.query("SELECT code, published FROM fatf_changes WHERE change='removed_grey'")}
        recorded |= {(c['code'], c['published']) for c in changes if c['change'] == 'removed_grey'}
        for code in grey['removed']:
            if (code, gp) not in recorded and code not in new:
                add(code, 'removed_grey', (old.get(code) or {}).get('status', 'grey' if baseline else 'not_listed'), 'removed', gp, gu,
                    f'{country_name(code)} is no longer subject to FATF increased monitoring (named in the statement).')
        with self.db.tx() as c:
            for code, n in new.items():
                if code in kept:
                    continue
                c.execute('INSERT INTO fatf_status(code,status,measures,published,source_url,verified_at,verified_how) VALUES(?,?,?,?,?,?,?) '
                          'ON CONFLICT(code) DO UPDATE SET status=excluded.status, measures=excluded.measures, published=excluded.published, '
                          'source_url=excluded.source_url, verified_at=excluded.verified_at, verified_how=excluded.verified_how',
                          (code, n['status'], n['measures'], n['published'], n['source_url'], checked_at, how))
            for ch in changes:
                if ch['new_status'] == 'removed':
                    c.execute('INSERT INTO fatf_status(code,status,measures,published,source_url,verified_at,verified_how) VALUES(?,?,?,?,?,?,?) '
                              'ON CONFLICT(code) DO UPDATE SET status=excluded.status, measures=excluded.measures, published=excluded.published, '
                              'source_url=excluded.source_url, verified_at=excluded.verified_at, verified_how=excluded.verified_how',
                              (ch['code'], 'removed', f'Removed from the {ch["old_status"] if ch["old_status"] in ("grey", "black") else "grey"} list',
                               ch['published'], ch['source_url'], checked_at, how))
            if keep_grey is None and keep_black is None:
                c.execute("UPDATE fatf_status SET verified_at=? WHERE status='removed'", (checked_at,))
            ids = []
            for ch in changes:
                ids.append(c.execute('INSERT INTO fatf_changes(code,change,old_status,new_status,published,checked_at,summary,source_url,origin) '
                                     'VALUES(?,?,?,?,?,?,?,?,?)', (ch['code'], ch['change'], ch['old_status'], ch['new_status'], ch['published'],
                                                                   checked_at, ch['summary'], ch['source_url'], 'baseline' if baseline else 'check')).lastrowid)
        self._pending_change_ids = ids
        return dict(changes=len(changes), baseline=baseline)

    # ---------------------------------------------------------- import of saved FATF pages
    def _read_saved(self, filename, data):
        """Text lines and the page's own address from a saved FATF page (.html / .mhtml) or the statement PDF. Untrusted data: read only."""
        if len(data or b'') > IMPORT_MAX_BYTES:
            raise FatfError(f'“{filename}” is larger than {IMPORT_MAX_BYTES // 1_000_000} MB.')
        try:
            f = manual.read(filename, data)
        except manual.ImportRefused as e:
            raise FatfError(str(e)) from e
        if f['kind'] == 'eml':
            raise FatfError(f'“{filename}”: import the FATF statement page itself (saved web page or PDF), not an email.')
        if f['kind'] == 'pdf':
            from .ingestion import reader
            pages = reader.extract_pages(data)
            text = '\n'.join(p.get('text') or '' for p in pages)
            lines = [re.sub(r'\s+', ' ', ln).strip() for ln in text.split('\n')]
            lines = [ln for ln in lines if ln]
            return lines, None, text, ' '.join(lines[:12])
        lines, links = _lines(f['html'])
        return lines, f['url'], '\n'.join(lines), f['title'] or ' '.join(lines[:12])

    @staticmethod
    def _which(title):
        head = (title or '').lower()
        if 'call for action' in head:
            return 'black'
        if 'increased monitoring' in head:
            return 'grey'
        return None

    @staticmethod
    def _statement_url(kind, url, published):
        if url and re.match(r'^https://www\.fatf-gafi\.org/', url):
            return url.split('#')[0]
        if published:
            d = date.fromisoformat(published)
            slug = 'increased-monitoring' if kind == 'grey' else 'call-for-action'
            return f'https://www.fatf-gafi.org/en/publications/High-risk-and-other-monitored-jurisdictions/{slug}-{MONTHS[d.month - 1]}-{d.year}.html'
        return TOPIC_URL

    @_synchronised
    def import_saved(self, files, actor='analyst'):
        """files: [(filename, bytes)] — the grey-list and/or black-list statement saved from the FATF website by a person.
        Each file is checked to be a FATF statement; nothing is fetched. Both statements → a full verification ('ok')."""
        if not files:
            raise FatfError('Choose the saved FATF statement(s).')
        if len(files) > 4:
            raise FatfError('Import at most 4 files at a time.')
        parsed, notes = {}, []
        for filename, data in files:
            lines, url, text, title = self._read_saved(filename, data)
            if url and not re.match(r'^https://www\.fatf-gafi\.org/', url):
                raise FatfError(f'“{filename}” was saved from {url}, not from www.fatf-gafi.org.')
            if not url and 'fatf' not in text.lower():
                raise FatfError(f'“{filename}” does not look like a FATF page.')
            kind = self._which(title)
            if kind is None:
                raise FatfError(f'“{filename}” is not one of the two FATF statements (“Jurisdictions under Increased Monitoring” or '
                                '“High-Risk Jurisdictions subject to a Call for Action”).')
            p = parse_grey(lines=lines) if kind == 'grey' else parse_black(lines=lines)
            if not p['listed']:
                raise FatfError(f'“{filename}”: no jurisdictions were recognised — nothing was updated. Save the complete page and try again.')
            if kind in parsed and (parsed[kind][0]['published'] or '') >= (p['published'] or ''):
                continue
            parsed[kind] = (p, dict(url=self._statement_url(kind, url, p['published']), published=p['published'], filename=filename))
            if not p['published']:
                notes.append(f'{filename}: FATF’s publication date was not found in the file — shown as “not stated”.')
        for kind, (p, link) in parsed.items():           # never move backwards to an older statement
            newest = self.db.one('SELECT MAX(published) m FROM fatf_status WHERE status=?', (kind,))['m']
            if newest and p['published'] and p['published'] < newest:
                raise FatfError(f'“{link["filename"]}” is the statement of {p["published"]}, older than the one already recorded ({newest}).')
        started = self._timestamp()
        status = 'ok' if len(parsed) == 2 else 'partial'
        links = {k: dict(url=v[1]['url'], published=v[1]['published'], period=v[1]['published'] or '') for k, v in parsed.items()}
        how = f'Saved FATF page imported by {actor}'
        result = self._apply(dict(links), parsed.get('grey', (None,))[0], parsed.get('black', (None,))[0], started, how=how)
        with self.db.tx() as c:
            cid = c.execute("INSERT INTO fatf_checks(started_at,status,detail) VALUES(?,?,?)", (started, 'running', '{}')).lastrowid
        detail = dict(method='import', statements=links, files=[v[1]['filename'] for v in parsed.values()], notes=notes, errors=[],
                      grey=len(parsed['grey'][0]['listed']) if 'grey' in parsed else None,
                      black=len(parsed['black'][0]['listed']) if 'black' in parsed else None, **result)
        if status == 'partial':
            missing = 'black list (call for action)' if 'grey' in parsed else 'grey list (increased monitoring)'
            detail['notes'].append(f'Only one statement was imported — import the {missing} statement as well to complete today’s verification.')
        with self.db.tx() as c:
            c.execute('UPDATE fatf_checks SET finished_at=?, status=?, detail=? WHERE id=?', (self._timestamp(), status, json.dumps(detail), cid))
            self.db.audit('fatf.import', None, dict(status=status, lists=sorted(parsed), changes=result['changes'], baseline=result['baseline']),
                          actor=actor, conn=c)
        self.recompute(actor=actor, reason_hint='saved FATF page imported')
        return dict(id=cid, status=status, **detail)

    # ---------------------------------------------------------- scores
    @_synchronised
    def recompute(self, actor='analyst', reason_hint=None):
        today = self.today()
        ok = self.last_check(ok_only=True)
        last_success = ok['started_at'] if ok else None
        statuses, factors = self._statuses(), self._factors()
        ratings = self.ratings.by_code()[0] if self.ratings else {}
        codes = set(countries.NAMES) | set(statuses)
        stored = {r['code']: dict(r) for r in self.db.query('SELECT * FROM country_scores')}
        ts = self._timestamp()
        changed = 0
        pending = getattr(self, '_pending_change_ids', [])
        with self.db.tx() as c:
            for code in sorted(codes):
                score, comps, flags = components(code, statuses.get(code), factors.get(code, {}), last_success, today, ratings.get(code))
                prev = stored.get(code)
                comps_json = json.dumps(dict(components=comps, flags=flags, methodology=METHODOLOGY_VERSION))
                if prev is None:
                    c.execute('INSERT INTO country_scores(code,score,previous,explanation,components,computed_at,changed_at) VALUES(?,?,?,?,?,?,?)',
                              (code, score, None, 'First calculation (methodology ' + METHODOLOGY_VERSION + ')', comps_json, ts, ts))
                    c.execute('INSERT INTO country_score_history(code,score,previous,explanation,changed_at) VALUES(?,?,?,?,?)',
                              (code, score, None, 'First calculation (methodology ' + METHODOLOGY_VERSION + ')', ts))
                    continue
                if prev['score'] != score:
                    why = explain(json.loads(prev['components'])['components'], comps)
                    c.execute('UPDATE country_scores SET score=?, previous=?, explanation=?, components=?, computed_at=?, changed_at=? WHERE code=?',
                              (score, prev['score'], why, comps_json, ts, ts, code))
                    c.execute('INSERT INTO country_score_history(code,score,previous,explanation,changed_at) VALUES(?,?,?,?,?)',
                              (code, score, prev['score'], why, ts))
                    for chid in pending:
                        c.execute('UPDATE fatf_changes SET score_before=?, score_after=? WHERE id=? AND code=?', (prev['score'], score, chid, code))
                    changed += 1
                else:
                    c.execute('UPDATE country_scores SET components=?, computed_at=? WHERE code=?', (comps_json, ts, code))
                    for chid in pending:
                        c.execute('UPDATE fatf_changes SET score_before=?, score_after=? WHERE id=? AND code=? AND score_before IS NULL',
                                  (score, score, chid, code))
            if changed:
                self.db.audit('fatf.scores', None, dict(changed=changed, methodology=METHODOLOGY_VERSION, reason=reason_hint or 'recalculation'),
                              actor=actor, conn=c)
        self._pending_change_ids = []
        return changed

    def set_factor(self, code, factor, value, source, as_of, reason, actor):
        code = (code or '').upper()
        if code not in countries.NAMES:
            raise FatfError('Unknown country code.')
        meta = FACTORS.get(factor)
        if not meta:
            raise FatfError('Unknown factor.')
        value = str(value).strip().lower()
        if meta['values'] is not None:
            if value not in meta['values']:
                raise FatfError(f'Choose one of: {", ".join(meta["values"])}.')
        else:
            try:
                v = int(value)
            except ValueError:
                raise FatfError('Enter a whole number.') from None
            if not meta['min'] <= v <= meta['max']:
                raise FatfError(f'The adjustment must be between {meta["min"]} and {meta["max"]}.')
            if len((reason or '').strip()) < 10:
                raise FatfError('Give a reason of at least 10 characters for a team adjustment.')
            value = str(v)
        source = (source or '').strip()
        if not source:
            raise FatfError('Name the source you checked (for example the official list or its web address).')
        try:
            date.fromisoformat((as_of or '')[:10])
        except ValueError:
            raise FatfError('Enter the date of the information (YYYY-MM-DD).') from None
        with self.db.tx() as c:
            c.execute('INSERT INTO country_factors(code,factor,value,source,as_of,reason,entered_by,entered_at) VALUES(?,?,?,?,?,?,?,?) '
                      'ON CONFLICT(code,factor) DO UPDATE SET value=excluded.value, source=excluded.source, as_of=excluded.as_of, '
                      'reason=excluded.reason, entered_by=excluded.entered_by, entered_at=excluded.entered_at',
                      (code, factor, value, source[:500], as_of[:10], (reason or '').strip()[:1000], actor, self._timestamp()))
            self.db.audit('fatf.factor_set', None, dict(country=code, factor=factor, value=value), actor=actor, conn=c)
        self.recompute(actor=actor, reason_hint='team factor')
        return self.country(code)

    def remove_factor(self, code, factor, actor):
        with self.db.tx() as c:
            n = c.execute('DELETE FROM country_factors WHERE code=? AND factor=?', ((code or '').upper(), factor)).rowcount
            if n:
                self.db.audit('fatf.factor_removed', None, dict(country=code.upper(), factor=factor), actor=actor, conn=c)
        self.recompute(actor=actor, reason_hint='team factor removed')
        return self.country(code)

    # ---------------------------------------------------------- views
    def _row(self, code, st, sc, last_success):
        comp = json.loads(sc['components']) if sc else dict(components=[], flags={})
        status = st['status'] if st else ('not_listed' if last_success else 'unknown')
        return dict(code=code, name=country_name(code),
                    official=dict(status=status, status_label=STATUS_LABEL[status], measures=st['measures'] if st else None,
                                  published=st['published'] if st else None, source_url=st['source_url'] if st else (TOPIC_URL if last_success else None),
                                  last_verified=(st['verified_at'] if st else last_success),
                                  verified_how=(st['verified_how'] if st else None)),
                    score=sc['score'] if sc else None, previous=sc['previous'] if sc else None, explanation=sc['explanation'] if sc else None,
                    changed_at=sc['changed_at'] if sc else None, flags=comp.get('flags', {}), components=comp.get('components', []))

    def countries_view(self, listing=None):
        ok = self.last_check(ok_only=True)
        last_success = ok['started_at'] if ok else None
        statuses = self._statuses()
        scores = {r['code']: r for r in self.db.query('SELECT * FROM country_scores')}
        codes = sorted(set(countries.NAMES) | set(statuses), key=country_name)
        rows = [self._row(c, statuses.get(c), scores.get(c), last_success) for c in codes]
        if listing:
            rows = [r for r in rows if r['official']['status'] == listing]
        for r in rows:
            r.pop('components', None)
        return rows

    def country(self, code):
        code = (code or '').upper()
        if code not in countries.NAMES and not self.db.one('SELECT 1 FROM fatf_status WHERE code=?', (code,)):
            raise FatfError('Unknown country code.')
        ok = self.last_check(ok_only=True)
        st = self.db.one('SELECT * FROM fatf_status WHERE code=?', (code,))
        sc = self.db.one('SELECT * FROM country_scores WHERE code=?', (code,))
        row = self._row(code, dict(st) if st else None, sc, ok['started_at'] if ok else None)
        row['history'] = [dict(r) for r in self.db.query('SELECT score, previous, explanation, changed_at FROM country_score_history WHERE code=? ORDER BY id DESC LIMIT 50', (code,))]
        row['changes'] = [dict(r) for r in self.db.query('SELECT * FROM fatf_changes WHERE code=? ORDER BY id DESC', (code,))]
        rmap, rv = self.ratings.by_code()
        if code in rmap:
            from .fatf_ratings import summary as rsum
            row['ratings'] = dict(rmap[code], **rsum(rmap[code]), fatf_updated=rv['fatf_updated'], labels=rv['data']['labels'])
        row['factors'] = [dict(r, label=FACTORS[r['factor']]['label']) for r in self.db.query('SELECT * FROM country_factors WHERE code=?', (code,)) if r['factor'] in FACTORS]
        return row

    def changes(self, limit=200):
        out = []
        for r in self.db.query('SELECT * FROM fatf_changes ORDER BY id DESC LIMIT ?', (limit,)):
            d = dict(r)
            d['country'] = country_name(d['code'])
            d['score_impact'] = (None if d['score_before'] is None else d['score_after'] - d['score_before'])
            out.append(d)
        return out

    def publications(self, limit=200):
        rows = self.db.query("SELECT id, source_id, url, title, published, first_seen, historical, doc_type FROM news_items "
                             "WHERE authority='fatf' ORDER BY COALESCE(published, first_seen) DESC LIMIT ?", (limit,))
        return [dict(r) for r in rows]

    def overview(self):
        last, ok = self.last_check(), self.last_check(ok_only=True)
        statuses = self._statuses()
        age = None
        if ok:
            age = (self._utcnow() - datetime.fromisoformat(ok['started_at'])).days
        latest = max([st['published'] or '' for st in statuses.values() if st['status'] in ('grey', 'black')] or ['']) or None
        missing_factors = self.db.one("SELECT COUNT(DISTINCT code) n FROM country_factors WHERE factor IN ('eu_high_risk','sanctions_programme')")['n']
        return dict(
            last_check=last, last_success=ok,
            statements=(ok['detail'].get('statements') if ok else None),
            counts=dict(grey=sum(1 for s in statuses.values() if s['status'] == 'grey'), black=sum(1 for s in statuses.values() if s['status'] == 'black'),
                        removed=sum(1 for s in statuses.values() if s['status'] == 'removed')),
            outdated=(ok is None or age > STALE_DAYS), days_since_success=age,
            latest_statement=latest, statement_stale=bool(latest and _days_since(latest, self.today()) > STATEMENT_STALE_DAYS),
            countries_total=len(set(countries.NAMES) | set(statuses)), countries_with_team_factors=missing_factors,
            methodology_version=METHODOLOGY_VERSION, due=self.due(), today=self.summary())

    def summary(self, day=None):
        """Daily summary. ``day``: YYYY-MM-DD (UTC). Distinguishes the check date from FATF's publication dates."""
        today = self.today().isoformat()
        day = (day or today)[:10]
        date.fromisoformat(day)
        like = day + '%'
        checks = [dict(r) for r in self.db.query('SELECT id, started_at, finished_at, status, detail FROM fatf_checks WHERE started_at LIKE ? ORDER BY id', (like,))]
        baseline_today = False
        for ck in checks:
            baseline_today |= bool(json.loads(ck.pop('detail') or '{}').get('baseline'))
        pubs = [dict(r) for r in self.db.query("SELECT url, title, published, first_seen FROM news_items WHERE authority='fatf' AND historical=0 "
                                               "AND first_seen LIKE ? ORDER BY id", (like,))]
        listing = [dict(c, country=country_name(c['code']), score_impact=(None if c['score_before'] is None else c['score_after'] - c['score_before']))
                   for c in (dict(r) for r in self.db.query('SELECT * FROM fatf_changes WHERE checked_at LIKE ? ORDER BY id', (like,)))]
        scores = [dict(r, country=country_name(r['code'])) for r in
                  self.db.query('SELECT code, score, previous, explanation, changed_at FROM country_score_history WHERE changed_at LIKE ? '
                                'AND previous IS NOT NULL ORDER BY id', (like,))]
        rated = [dict(id=r['id'], fatf_updated=r['fatf_updated'], imported_at=r['imported_at'], filename=r['filename'],
                      notices=json.loads(r['notices'])) for r in self.db.query('SELECT * FROM fatf_ratings_versions WHERE imported_at LIKE ? ORDER BY id', (like,))]
        news_checked = self.db.query("SELECT id, last_success FROM news_sources WHERE id IN ('fatf_publications','fatf_jurisdictions')")
        pub_ok = any((r['last_success'] or '').startswith(day) for r in news_checked)
        ok_today = any(c['status'] == 'ok' for c in checks)
        partial_today = any(c['status'] == 'partial' for c in checks)
        baseline_only = bool(listing) and all(c['origin'] == 'baseline' for c in listing)
        if not ok_today:
            message = (f'The FATF lists were only partly confirmed on {day} (see the last check for which part) — '
                       'updates for this day are not fully known.' if partial_today else
                       f'No successful FATF check on {day}. Updates for this day are unknown — this is not a “no updates” result.'
                       if checks else f'No FATF check ran on {day}. Updates for this day are unknown.')
            state = 'unknown'
        elif not pubs and not listing and not scores and not rated:
            message = 'No new FATF updates found today.' if day == today else f'No new FATF updates found on {day}.'
            state = 'none'
        else:
            bits = []
            if pubs:
                bits.append(f'{len(pubs)} new publication{"s" if len(pubs) != 1 else ""}')
            if listing:
                bits.append(f'{len(listing)} listing change{"s" if len(listing) != 1 else ""}' + (' (recorded at the first check)' if baseline_only else ''))
            for rv in rated:
                hi = sum(1 for n in rv['notices'] if n['importance'] == 'high')
                bits.append(f'new FATF ratings file (FATF version {rv["fatf_updated"] or "date not stated"}): {len(rv["notices"])} notice'
                            f'{"s" if len(rv["notices"]) != 1 else ""}, {hi} important')
            if scores:
                bits.append(f'{len(scores)} score change{"s" if len(scores) != 1 else ""}' + (' (first verification of the FATF lists)' if baseline_today else ''))
            message = ', '.join(bits) + '.'
            state = 'updates'
        if ok_today and not pub_ok:
            message += ' The FATF publications page was not checked successfully today, so new publications may be missing.'
        return dict(day=day, state=state, message=message, checks=checks, publications=pubs, listing_changes=listing, score_changes=scores, ratings=rated,
                    publications_checked=pub_ok)

    def summary_text(self, day=None):
        s = self.summary(day)
        out = [f'FATF daily summary — {s["day"]} (dates of checks are this application’s; publication dates are FATF’s)', s['message']]
        for p in s['publications']:
            out.append(f'• Publication: {p["title"]} — FATF date {p["published"] or "not stated"}; found {p["first_seen"][:10]} — {p["url"]}')
        for c in s['listing_changes']:
            imp = '' if c['score_impact'] is None else f'; score {c["score_before"]} → {c["score_after"]} ({c["score_impact"]:+d})'
            out.append(f'• {c["country"]}: {c["summary"]} FATF published {c["published"] or "date not stated"}; checked {c["checked_at"][:10]}{imp} — {c["source_url"]}')
        for rv in s['ratings']:
            for n in rv['notices']:
                out.append(f'• [{n["importance"].upper()}] {n["title"]} — {n["detail"]}')
        for c in s['score_changes']:
            out.append(f'• Score {c["country"]}: {c["previous"]} → {c["score"]} — {c["explanation"]} (application score, not FATF)')
        return '\n'.join(out)
