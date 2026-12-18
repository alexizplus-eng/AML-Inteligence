"""Explainable name comparison. Scores are deterministic string similarity, never identity probability."""
from .normalize import CONNECTORS, canonical_token, has_non_latin, name_tokens, normalize_name


def jaro_winkler(s1: str, s2: str) -> float:
    if s1 == s2:
        return 1.0
    l1, l2 = len(s1), len(s2)
    if not l1 or not l2:
        return 0.0
    window = max(l1, l2) // 2 - 1
    m1, m2 = [False] * l1, [False] * l2
    matches = 0
    for i, c in enumerate(s1):
        lo, hi = max(0, i - window), min(i + window + 1, l2)
        for j in range(lo, hi):
            if not m2[j] and s2[j] == c:
                m1[i] = m2[j] = True
                matches += 1
                break
    if not matches:
        return 0.0
    t, k = 0, 0
    for i in range(l1):
        if m1[i]:
            while not m2[k]:
                k += 1
            if s1[i] != s2[k]:
                t += 1
            k += 1
    t /= 2
    jaro = (matches / l1 + matches / l2 + (matches - t) / matches) / 3
    prefix = 0
    for a, b in zip(s1[:4], s2[:4]):
        if a != b:
            break
        prefix += 1
    return jaro + prefix * 0.1 * (1 - jaro)


def _token_alignment(a, b):
    """Greedy best alignment of tokens; returns (average similarity over the shorter list, matched pairs)."""
    if not a or not b:
        return 0.0, []
    short, long_ = (a, b) if len(a) <= len(b) else (b, a)
    used = set()
    total = 0.0
    pairs = []
    for t in short:
        best, best_j = 0.0, None
        for j, u in enumerate(long_):
            if j in used:
                continue
            s = 1.0 if canonical_token(t) == canonical_token(u) else jaro_winkler(t, u)
            if len(t) == 1 or len(u) == 1:  # initials
                s = 0.9 if t[0] == u[0] else 0.0
            if s > best:
                best, best_j = s, j
        if best_j is not None:
            used.add(best_j)
            pairs.append((t, long_[best_j], round(best, 3)))
        total += best
    return total / len(short), pairs


def compare_pair(customer: str, candidate: str, corporate=False):
    ca, fa = name_tokens(customer, corporate)
    cb, fb = name_tokens(candidate, corporate)
    if not ca or not cb:
        return dict(key='missing', score=0.0, note='Name not supplied.')
    if ca == cb:
        note = 'Normalised names are identical'
        if normalize_name(customer) != normalize_name(candidate) and set(normalize_name(customer).split()) ^ set(normalize_name(candidate).split()) <= CONNECTORS:
            note += ' after ignoring the patronymic connector (e.g. “bin”), which lists often omit'
        if corporate and set(fa) != set(fb):
            return dict(key='partial', score=0.97, note=note + ' but legal forms differ (' + (', '.join(fa) or 'none') + ' vs ' + (', '.join(fb) or 'none') + ').')
        return dict(key='exact', score=1.0, note=note + '.')
    if sorted(ca) == sorted(cb):
        return dict(key='exact', score=0.99, note='Same name tokens in a different order (e.g. surname first).')
    if ''.join(ca) == ''.join(cb) or ''.join(sorted(ca)) == ''.join(sorted(cb)) or ''.join(reversed(ca)) == ''.join(cb):
        return dict(key='variation', score=0.97, note='Same letters with different word spacing/order (common in romanised Chinese, Korean or compound names).')
    if [canonical_token(t) for t in sorted(ca)] == [canonical_token(t) for t in sorted(cb)]:
        return dict(key='variation', score=0.95, note='Recognised spelling/transliteration variant of a given name.')
    avg, pairs = _token_alignment(ca, cb)
    sa, sb = set(ca), set(cb)
    coverage = min(len(ca), len(cb)) / max(len(ca), len(cb))
    if (sa < sb or sb < sa):
        return dict(key='partial', score=round(0.85 + 0.1 * coverage, 3), note='One name contains all tokens of the other (e.g. middle name omitted).', pairs=pairs)
    score = round(avg * (0.75 + 0.25 * coverage), 3)
    if avg >= 0.9 and coverage >= 0.5:
        return dict(key='variation', score=score, note='Tokens are similar but not identical (possible spelling or transliteration variation).', pairs=pairs)
    if avg >= 0.8:
        return dict(key='verify', score=score, note='Some tokens are similar; the names may refer to different people.', pairs=pairs)
    return dict(key='contradictory', score=score, note='Names are materially different.', pairs=pairs)


ORDER = {'exact': 0, 'partial': 1, 'variation': 2, 'verify': 3, 'contradictory': 4, 'missing': 5}


def compare_names(customer_names, candidate_names, corporate=False, *, threshold=None):
    """Compare every customer name/alias with every candidate name/alias; return the best explained pair."""
    best = None
    for a in customer_names:
        for b in candidate_names:
            if not a or not b:
                continue
            r = compare_pair(a, b, corporate)
            # A lower-scoring partial match must not hide a qualifying alias.
            if threshold is not None and r['score'] < threshold:
                continue
            r.update(customer_value=a, candidate_value=b)
            if best is None or (ORDER[r['key']], -r['score']) < (ORDER[best['key']], -best['score']):
                best = r
    if best is None:
        return dict(key='missing', score=0.0, note='Name not supplied.', customer_value='', candidate_value='')
    if any(has_non_latin(x) for x in [*customer_names, *candidate_names]):
        best['note'] += ' Non-Latin script was transliterated automatically; verify with a qualified reader.'
        if best['key'] == 'contradictory':
            best['key'] = 'verify'
            best['note'] += ' Scripts that omit vowels (e.g. Hebrew, Arabic) cannot be reliably compared with Latin spellings, so this is not treated as a contradiction.'
    return best


def similarity(a: str, b: str, corporate=False) -> float:
    return compare_pair(a, b, corporate)['score']
