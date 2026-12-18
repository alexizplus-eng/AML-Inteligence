"""Partial-date parsing that keeps precision and day/month ambiguity explicit."""
import re
from dataclasses import dataclass, field
from datetime import date

MONTHS = {m: i for i, m in enumerate(['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'], 1)}
MONTHS.update({'sept': 9, 'january': 1, 'february': 2, 'march': 3, 'april': 4, 'june': 6, 'july': 7, 'august': 8,
               'september': 9, 'october': 10, 'november': 11, 'december': 12})


@dataclass
class PartialDate:
    raw: str
    year: int | None = None
    month: int | None = None
    day: int | None = None
    approximate: bool = False
    alternatives: list = field(default_factory=list)  # other (y, m, d) readings for ambiguous numeric formats

    @property
    def precision(self):
        return 'day' if self.day else 'month' if self.month else 'year' if self.year else 'none'

    def readings(self):
        return [(self.year, self.month, self.day), *self.alternatives]

    def label(self):
        if not self.year:
            return 'unparsed'
        parts = [f'{self.year:04d}', f'{self.month:02d}' if self.month else '??', f'{self.day:02d}' if self.day else '??']
        out = '-'.join(parts)
        if self.alternatives:
            out += ' (day/month order ambiguous)'
        if self.approximate:
            out += ' (approx.)'
        return out


def _valid(y, m, d):
    try:
        if m and d:
            date(y, m, d)
        elif m and not 1 <= m <= 12:
            return False
        return 1800 <= y <= 2100
    except ValueError:
        return False


def parse(value) -> PartialDate:
    raw = str(value or '').strip()
    pd = PartialDate(raw)
    s = raw.casefold()
    if not s:
        return pd
    if re.search(r'\b(circa|ca\.?|approx\.?|approximately|about|c\.)\s*', s) or '~' in s:
        pd.approximate = True
        s = re.sub(r'\b(circa|ca\.?|approx\.?|approximately|about|c\.)\s*', '', s).replace('~', '')
    s = re.sub(r'\(.*?\)', ' ', s).strip()
    s = re.sub(r'(\d)(st|nd|rd|th)\b', r'\1', s)
    # ISO-like: 1970-02-20, 1970/02/20, 1970.02, 1970-02
    m = re.fullmatch(r'(\d{4})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?(?:t.*)?', s)
    if m:
        y, mo, d = int(m[1]), int(m[2]), int(m[3]) if m[3] else None
        if _valid(y, mo, d):
            pd.year, pd.month, pd.day = y, mo, d
        return pd
    # Numeric day-first or month-first: 20/02/1970, 02-20-1970
    m = re.fullmatch(r'(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})', s)
    if m:
        a, b, y = int(m[1]), int(m[2]), int(m[3])
        readings = []
        if _valid(y, b, a):
            readings.append((y, b, a))  # day-first (European default)
        if a != b and _valid(y, a, b):
            readings.append((y, a, b))  # month-first
        if readings:
            pd.year, pd.month, pd.day = readings[0]
            pd.alternatives = readings[1:]
        return pd
    # Month-year numeric: 02/1970
    m = re.fullmatch(r'(\d{1,2})[-/.](\d{4})', s)
    if m and _valid(int(m[2]), int(m[1]), None):
        pd.year, pd.month = int(m[2]), int(m[1])
        return pd
    # Textual: 20 Feb 1970, Feb 20 1970, February 1970
    words = re.findall(r'[a-z]+|\d+', s)
    months = [MONTHS[w] for w in words if w in MONTHS]
    nums = [int(w) for w in words if w.isdigit()]
    years = [n for n in nums if 1800 <= n <= 2100]
    if months and years:
        y = years[0]
        days = [n for n in nums if n != y and 1 <= n <= 31]
        d = days[0] if days else None
        if _valid(y, months[0], d):
            pd.year, pd.month, pd.day = y, months[0], d
        return pd
    m = re.fullmatch(r'(\d{4})', s.strip())
    if m and _valid(int(m[1]), None, None):
        pd.year = int(m[1])
        return pd
    # Year ranges like "1968-1970" or "1968 to 1970" are approximate years.
    m = re.fullmatch(r'(\d{4})\s*(?:-|to|–)\s*(\d{4})', s)
    if m:
        pd.year, pd.approximate = int(m[1]), True
        pd.alternatives = [(y, None, None) for y in range(int(m[1]) + 1, int(m[2]) + 1)][:10]
    return pd


def compare(a: PartialDate, b: PartialDate):
    """Return (status_key, explanation). Keys: exact, partial, variation, contradictory, verify."""
    if not a.year or not b.year:
        return 'verify', 'At least one date could not be parsed; check the original wording.'
    best = None
    for ra in a.readings():
        for rb in b.readings():
            ya, ma, da = ra
            yb, mb, db = rb
            if ya != yb:
                if (a.approximate or b.approximate) and abs(ya - yb) <= 2:
                    best = best or ('variation', 'Years differ but at least one date is approximate.')
                continue
            if ma and mb and ma != mb:
                if da and db and ma == db and da == mb:
                    best = best or ('variation', 'Day and month appear transposed; verify the format used by the source.')
                continue
            if da and db and da != db:
                continue
            if ma and mb and da and db:
                if a.alternatives or b.alternatives:
                    return 'verify', 'Dates agree under one reading but the day/month order is ambiguous.'
                return 'exact', 'Full dates agree.'
            return 'partial', f'Consistent at {min(a.precision, b.precision, key=["year", "month", "day"].index)} precision only.'
    if best:
        return best
    return 'contradictory', 'Reported dates differ.'
