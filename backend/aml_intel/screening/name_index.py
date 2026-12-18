"""Shortlist names without dropping a pair that the identity scorer could accept."""
from collections import defaultdict
from math import ceil

from ..identity.names import jaro_winkler
from ..identity.normalize import canonical_token, name_tokens


def _letters(word):
    """Distinguish repeated letters so the intersection counts multiplicity."""
    seen = defaultdict(int)
    for ch in word:
        seen[ch] += 1
        yield ch, seen[ch]


class _Words:
    """One bit per distinct word of a fixed length on the public list."""

    def __init__(self, words):
        self.words = words
        self.letters = defaultdict(int)
        self.initial = defaultdict(int)
        for i, word in enumerate(words):
            bit = 1 << i
            self.initial[word[0]] |= bit
            for key in _letters(word):
                self.letters[key] |= bit

    def near(self, query, cutoff):
        a, b = len(query), len(self.words[0])
        first = self.initial.get(query[0], 0)
        if min(a, b) == 1:
            mask = first  # initials always need the same first letter
        else:
            # With m shared letters, Jaro <= (m/a + m/b + 1)/3.
            # Bound the Winkler prefix bonus by 0 if initials differ and
            # by the maximum possible prefix otherwise. Never round up a tie.
            def needed(bonus):
                jaro = (cutoff - bonus) / (1 - bonus)
                return max(1, ceil((3 * jaro - 1) / (1 / a + 1 / b) - 1e-10))

            same = needed(.1 * min(a, b, 4))
            different = needed(0)
            if same > min(a, b):
                return
            # masks[n] contains words sharing at least n letters so far.
            masks = [-1] + [0] * different
            for i, key in enumerate(_letters(query), 1):
                bits = self.letters.get(key, 0)
                if bits:
                    for n in range(min(i, different), 0, -1):
                        masks[n] |= masks[n - 1] & bits
            mask = masks[different] | (first & masks[same])
        while mask:
            i = mask.bit_length() - 1
            mask ^= 1 << i
            word = self.words[i]
            if min(a, b) == 1 or jaro_winkler(query, word) >= cutoff:
                yield word


class NameIndex:
    """Handles both person and company rules, including joined and reordered names."""

    def __init__(self, entries):
        self.joined = defaultdict(set)
        self.words = defaultdict(set)
        self.variants = defaultdict(set)
        self.long = set()
        self.size = len(entries)
        for i, entry in enumerate(entries):
            modes = (True, False) if entry.kind.lower() in ('individual', 'person') else (True,)
            for name in (entry.name, *entry.aliases):
                for corporate in modes:
                    parts = name_tokens(name, corporate)[0]
                    if not parts:
                        continue
                    for key in (''.join(parts), ''.join(sorted(parts))):
                        self.joined[key].add(i)
                    for word in parts:
                        if len(word) > 48:
                            self.long.add(i)  # bound indexing work, never discard long names
                            continue
                        self.words[word].add(i)
                        canonical = canonical_token(word)
                        if canonical != word:
                            self.variants[canonical].add(i)
        lengths = defaultdict(list)
        for word in self.words:
            lengths[len(word)].append(word)
        self.groups = [_Words(words) for words in lengths.values()]

    def candidates(self, queries, corporate, threshold):
        # A weighted average can only reach the threshold if at least one
        # aligned pair reaches it. Allow for the final three-decimal rounding.
        cutoff = threshold - .000500001
        found = self.long.copy()
        tokens = set()
        for name in queries:
            for mode in ((True,) if corporate else (False, True)):
                parts = name_tokens(name, mode)[0]
                tokens.update(parts)
                for key in (''.join(parts), ''.join(sorted(parts)), ''.join(reversed(parts))):
                    found.update(self.joined.get(key, ()))
        for token in tokens:
            if len(token) > 48 or cutoff <= 0:
                return range(self.size)
            key = canonical_token(token)
            found.update(self.variants.get(key, ()))
            found.update(self.words.get(key, ()))
            for group in self.groups:
                for word in group.near(token, cutoff):
                    found.update(self.words[word])
        return sorted(found)
