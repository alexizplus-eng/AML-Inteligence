"""Independent check of a screening provider's own match results.

Bridger, World-Check and WorldCompliance print their own verdicts: a similarity score, ✓ / × marks next to each field, an age.
Those verdicts are sometimes wrong or overstated (a ✓ next to two different years, "Score 100" when only the name agrees).
This module re-checks every such claim against the values printed beside it, with the same deterministic rules as the
identity engine, and explains each disagreement. It never decides whether the subject is the customer.

Verdicts
  confirmed   the provider's result is supported by the values shown
  overstated  the provider shows a match, but the values only agree partly (year only, weak attribute, score from name only)
  incorrect   the provider's result contradicts the values it prints
  incomplete  the provider's summary leaves out data that its own full record contains
  clarified   the provider's mark is easy to misread (e.g. × meaning "nothing to compare", not "different")
  conflict    provider data that does not fit the customer (e.g. an age that gives a different birth period)
"""
import re
from datetime import date, timedelta

from . import countries, dates, names, normalize

VERDICTS = {
    'confirmed': 'Provider result confirmed',
    'overstated': 'Provider result overstated',
    'incorrect': 'Provider result incorrect',
    'incomplete': 'Provider summary incomplete',
    'clarified': 'Provider mark clarified',
    'conflict': 'Provider data conflicts with customer',
}
SERIOUS = ('incorrect', 'overstated', 'incomplete', 'conflict')


def _item(provider, field, provider_says, verdict, finding, page=None):
    return dict(provider=provider, field=field, provider_says=provider_says, verdict=verdict, label=VERDICTS[verdict],
                finding=finding, page=page)


def _years(values):
    out = []
    for v in values:
        d = dates.parse(re.sub(r'/00', '', str(v)))
        if d.year and d.year not in out:
            out.append(d.year)
    return out


def _listed_dobs(cand):
    return [v['value'] for v in (cand.get('attributes') or {}).get('dob', [])]


def _cmp_date(client, provider):
    return dates.compare(dates.parse(client), dates.parse(re.sub(r'/00', '', provider)))


def _full(d):
    p = dates.parse(d)
    if p.year and p.month and p.day and not p.alternatives:
        return date(p.year, p.month, p.day)
    return None


def age_on(born: date, on: date):
    return on.year - born.year - ((on.month, on.day) < (born.month, born.day))


def birth_window(age: int, on: date):
    """Someone aged `age` on `on` was born after `latest-1yr` and on or before `latest`."""
    def minus_years(d, n):
        try:
            return d.replace(year=d.year - n)
        except ValueError:  # 29 Feb
            return d.replace(year=d.year - n, day=28)
    latest = minus_years(on, age)
    earliest = minus_years(on, age + 1) + timedelta(days=1)
    return earliest, latest


def _fmt(d: date):
    return f'{d.day} {d.strftime("%b")} {d.year}'


def check_age(provider, age, on_text, customer_dob, source_note='', page=None, derived_from_inferred=False):
    on = _full(on_text)
    if not on:
        return None
    lo, hi = birth_window(age, on)
    window = f'born between {_fmt(lo)} and {_fmt(hi)}'
    cust = _full(customer_dob or '')
    says = f'Age {age} on {_fmt(on)}{source_note}'
    if not cust:
        cy = dates.parse(customer_dob or '').year
        if cy and not (lo.year <= cy <= hi.year):
            return _item(provider, 'Age', says, 'conflict',
                         f'This age means the person was {window}. The customer’s birth year {cy} falls outside that period.', page)
        return _item(provider, 'Age', says, 'confirmed' if cy else 'clarified',
                     f'This age means the person was {window}.' + ('' if cy else ' Add the customer’s full date of birth to compare.'), page)
    real = age_on(cust, on)
    if real == age:
        return _item(provider, 'Age', says, 'confirmed',
                     f'The customer (born {_fmt(cust)}) was also {age} on {_fmt(on)} — consistent.', page)
    extra = (' World-Check marks its date of birth as inferred, so this age is probably calculated from an estimated year, not reported by a source. '
             'Treat it as a pointer, not proof.') if derived_from_inferred else ''
    return _item(provider, 'Age', says, 'conflict',
                 f'This age means the person was {window}. The customer, born {_fmt(cust)}, was {real} on that date, not {age}.{extra}', page)


def _weak_equal(label, a, b):
    if label.lower() in ('citizenship', 'nationality', 'country location', 'country', 'residence'):
        ca, cb = countries.canonical(a), countries.canonical(b)
        return bool(ca) and ca == cb
    return a.strip().casefold() == b.strip().casefold()


def _check_world_check(claims, cand, profile):
    out = []
    P = 'World-Check'
    listed = _listed_dobs(cand)
    inferred = any('inferred' in str(v).lower() for v in listed)
    for r in claims.get('rows', []):
        lab, client, prov, mark, page = r['label'], r['client'], r['provider'], r['mark'], r.get('page')
        says = f'{mark}  {client or "—"}  vs  {prov or "—"}'
        if not prov:
            if mark == '×':
                out.append(_item(P, lab, says, 'clarified',
                                 'World-Check holds no value for the listed person, so there was nothing to compare. '
                                 'The × means “not compared”, not “different” — and it is not a match either.', page))
            continue
        if lab.lower() == 'name':
            res = names.compare_pair(client, prov)
            k = res['key']
            agree = k in ('exact', 'partial', 'variation')
            if mark == '✓' and agree:
                out.append(_item(P, lab, says, 'confirmed', res['note']
                                 + ' A name match alone never establishes identity.', page))
            elif mark == '✓':
                out.append(_item(P, lab, says, 'incorrect', f'World-Check ticks the name, but the names do not clearly agree ({res["note"]})', page))
            elif agree:
                out.append(_item(P, lab, says, 'incorrect', 'World-Check marks the name ×, but the names agree.', page))
            else:
                out.append(_item(P, lab, says, 'confirmed', 'The names differ, as World-Check shows.', page))
        elif lab.lower() in ('date of birth', 'dob'):
            k, expl = _cmp_date(client, prov)
            alt = [y for y in _years(listed) if y != dates.parse(prov).year]
            cy = dates.parse(client).year
            if mark == '✓' and k == 'exact':
                out.append(_item(P, lab, says, 'confirmed', 'Full dates of birth agree.', page))
            elif mark == '✓' and k in ('partial', 'variation'):
                out.append(_item(P, lab, says, 'overstated',
                                 f'Only the year agrees; World-Check has no day or month' + (' and marks its date as inferred (estimated)' if inferred else '')
                                 + '. A ✓ here does not confirm the date of birth.', page))
            elif mark == '✓':
                fit = cy in alt
                out.append(_item(P, lab, says, 'incorrect',
                                 f'World-Check ticks this row, but the years differ: customer {cy}, World-Check {prov}.'
                                 + (f' World-Check’s own Key Data also lists {", ".join(map(str, alt))} as an inferred (estimated) year, so the customer’s year is one of '
                                    'two estimates — that is a possibility, not a match.' if fit else ' No other date in the record agrees.'), page))
            elif k == 'exact':
                out.append(_item(P, lab, says, 'incorrect', 'World-Check marks ×, but the full dates agree.', page))
            else:
                out.append(_item(P, lab, says, 'confirmed', f'The dates do not fully agree, as World-Check shows ({expl.lower()}).', page))
        else:
            eq = _weak_equal(lab, client, prov)
            if mark == '✓' and eq:
                out.append(_item(P, lab, says, 'confirmed', 'Values agree. This is a weak identifier shared by many people — it supports but cannot establish identity.', page))
            elif mark == '✓':
                out.append(_item(P, lab, says, 'incorrect', 'World-Check ticks this row, but the values differ.', page))
            elif eq:
                out.append(_item(P, lab, says, 'incorrect', 'World-Check marks ×, but the values agree.', page))
            else:
                out.append(_item(P, lab, says, 'confirmed', 'The values differ, as World-Check shows.', page))
    if claims.get('age'):
        dob = profile.get('dob') or next((r['client'] for r in claims.get('rows', []) if r['label'].lower() == 'date of birth'), '')
        it = check_age(P, claims['age']['value'], claims.get('age_as_of', ''), dob, ' (World-Check Key Data)', claims['age'].get('page'), inferred)
        if it:
            out.append(it)
    return out


def _check_bridger(claims, cand, profile):
    out = []
    P = 'Bridger Insight XG'
    score = claims.get('score')
    listed = _listed_dobs(cand)
    name_ok, dob_k, dob_row = None, None, None
    for r in claims.get('rows', []):
        lab, client, prov, page = r['label'], r['client'], r['provider'], r.get('page')
        if not prov or not client:
            continue
        says = f'{client}  vs  {prov}'
        if lab.lower() == 'name':
            res = names.compare_pair(client, prov)
            name_ok = res['key'] in ('exact', 'partial', 'variation')
            out.append(_item(P, 'Name', says, 'confirmed' if name_ok else 'incorrect',
                             res['note'] if name_ok
                             else f'Bridger presents this as the best match, but the names do not clearly agree ({res["note"]})', page))
        elif lab.lower() in ('dob', 'date of birth'):
            dob_k, expl = _cmp_date(client, prov)
            dob_row = r
            shown = _years([prov])
            others = [y for y in _years(listed) if y not in shown]
            if dob_k == 'exact':
                out.append(_item(P, 'Date of birth', says, 'confirmed', 'Full dates of birth agree.', page))
            elif dob_k in ('partial', 'variation'):
                out.append(_item(P, 'Date of birth', says, 'overstated', 'Only the year agrees — the list record has no day or month.', page))
            else:
                out.append(_item(P, 'Date of birth', says, 'incorrect', 'The dates of birth differ, yet the record is returned as a match.', page))
            if others:
                out.append(_item(P, 'Date of birth', f'Match Summary shows {prov}', 'incomplete',
                                 f'The full profile further down the same report also lists {", ".join(map(str, others))}. '
                                 'The summary shows only one of the possible years, which makes the match look stronger than the record supports.', page))
    if score:
        try:
            sc = float(score)
        except ValueError:
            sc = 0
        if sc >= 90:
            if name_ok and dob_k == 'exact':
                out.insert(0, _item(P, 'Score', f'Score {score}', 'confirmed', 'Name and full date of birth agree.', claims.get('page')))
            else:
                parts = ['no reliable name comparison row was found' if name_ok is None else 'the name agrees' if name_ok else 'the name does not clearly agree']
                if dob_k in ('partial', 'variation'):
                    parts.append('the date of birth agrees only by year')
                elif dob_k == 'contradictory':
                    parts.append('the date of birth differs')
                elif dob_row is None:
                    parts.append('no date of birth was compared')
                parts.append('no ID number was compared')
                out.insert(0, _item(P, 'Score', f'Score {score}', 'overstated',
                                    f'A score of {score} reflects name similarity. Behind it: ' + ', '.join(parts) + '. '
                                    'It is not a confirmation that this is your customer.', claims.get('page')))
    return out


def _check_wco(claims, cand, profile):
    return [_item('WorldCompliance', 'Customer comparison', 'No client data in this print-out', 'clarified',
                  'A WorldCompliance profile describes only the listed person; it makes no claim about your customer. '
                  'Its details are compared with your customer in the identity assessment above.', 1)]


def check(profile: dict, cand: dict):
    claims = cand.get('provider_claims')
    if not claims:
        return None
    fn = {'World-Check': _check_world_check, 'Bridger Insight XG': _check_bridger, 'WorldCompliance': _check_wco}.get(claims.get('provider'))
    items = fn(claims, cand, profile or {}) if fn else []
    for a in (cand.get('source_age_checks') or []):
        if a.get('item'):
            items.append(a['item'])
    counts = {k: sum(1 for i in items if i['verdict'] == k) for k in VERDICTS}
    bad = sum(counts[k] for k in SERIOUS)
    if counts['incorrect']:
        headline = f"{counts['incorrect']} of {claims['provider']}'s results are contradicted by the values it prints"
    elif bad:
        headline = f"{claims['provider']}'s result looks stronger than the evidence supports ({bad} point(s) to review)"
    elif items:
        headline = f"{claims['provider']}'s results are consistent with the values shown"
    else:
        headline = 'No provider results to check'
    return dict(provider=claims['provider'], items=items, counts=counts, headline=headline, needs_review=bad > 0)


# ------------------------------------------------------------------ ages in source articles
AGE_PATTERNS = [
    r'{n}[^.;:()]{{0,40}}?,\s*(?:aged\s+)?(\d{{2}})\s*,',        # "Jane Example Doe, 24, was ..."
    r'{n}[^.;:()]{{0,40}}?\((\d{{2}})\)',                       # "Example Doe (24)"
    r'(\d{{2}})-year-old[^.;:]{{0,60}}?{n}',                    # "24-year-old ... Example Doe"
    r'{n}[^.;:]{{0,40}}?\baged\s+(\d{{2}})\b',                  # "Example Doe, aged 24"
]


def ages_in_text(text: str, listed_name: str):
    toks = [t for t in re.findall(r'\w+', listed_name) if len(t) > 2 and t.lower() not in normalize.CONNECTORS]
    if not toks:
        return []
    keys = {' '.join(toks), ' '.join(toks[-2:]), toks[-1]} if len(toks) > 1 else {toks[0]}
    found = []
    for key in sorted(keys, key=len, reverse=True):
        n = r'\b' + r'\s+'.join(map(re.escape, key.split())) + r'\b'
        for pat in AGE_PATTERNS:
            for m in re.finditer(pat.format(n=n), text, flags=re.I):
                age = int(m.group(1))
                if 14 <= age <= 99:
                    s = max(0, m.start() - 40)
                    snippet = re.sub(r'\s+', ' ', text[s:m.end() + 40]).strip()
                    if not any(f['age'] == age and f['snippet'] == snippet for f in found):
                        found.append(dict(age=age, snippet=snippet))
    return found


def published_date(raw_html: str):
    for pat in (r'(?:article:published_time|datePublished|pubdate|publish-date|date)["\']?\s*(?:content|:)\s*=?\s*["\'](\d{4}-\d{2}-\d{2})',
                r'"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2})', r'<time[^>]+datetime="(\d{4}-\d{2}-\d{2})'):
        m = re.search(pat, raw_html, flags=re.I)
        if m:
            return m.group(1)
    return None


def date_near_url(evidence: str):
    m = re.search(r'(\d{1,2}-[A-Za-z]{3}-\d{4}|\d{4}-\d{2}-\d{2}|[A-Z][a-z]+ \d{1,2}, \d{4})', evidence or '')
    return m.group(1) if m else None
