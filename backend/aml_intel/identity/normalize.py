"""Deterministic name normalisation: Unicode folding, transliteration, honorifics and corporate suffixes.

Transliteration here is a simplified, rule-based romanisation (Greek ELOT-like, Cyrillic BGN-like, basic
Arabic consonant skeleton), with the anyascii library as fallback for every other script. It supports *candidate discovery*; it is not an authoritative conversion and
its output must never be treated as proof that two names refer to the same person.
"""
import re
import unicodedata

try:  # full-script fallback (Chinese, Korean, Hebrew, Armenian, Georgian, Thai, …); ISC licence
    from anyascii import anyascii as _anyascii
except ImportError:  # pragma: no cover
    _anyascii = None

GREEK = {
    'α': 'a', 'β': 'v', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'ζ': 'z', 'η': 'i', 'θ': 'th', 'ι': 'i', 'κ': 'k',
    'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'π': 'p', 'ρ': 'r', 'σ': 's', 'ς': 's', 'τ': 't',
    'υ': 'y', 'φ': 'f', 'χ': 'ch', 'ψ': 'ps', 'ω': 'o',
}
GREEK_DIGRAPHS = {'ου': 'ou', 'αι': 'ai', 'ει': 'ei', 'οι': 'oi', 'μπ': 'b', 'ντ': 'nt', 'γκ': 'gk', 'γγ': 'ng', 'αυ': 'av', 'ευ': 'ev'}
CYRILLIC = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i',
    'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
    'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '',
    'э': 'e', 'ю': 'yu', 'я': 'ya', 'і': 'i', 'ї': 'yi', 'є': 'ye', 'ґ': 'g', 'ў': 'u',
}
ARABIC = {
    'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh',
    'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z',
    'ع': '', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w',
    'ي': 'y', 'ى': 'a', 'ة': 'a', 'ء': '', 'ئ': 'y', 'ؤ': 'w',
}
# Patronymic connectors ("son/daughter of"): often omitted by list providers, so they are ignored when comparing.
CONNECTORS = {'bin', 'binti', 'binte', 'bint', 'ibn', 'bte', 'bt', 'ben', 'ould', 'oglu', 'ogly', 'kyzy', 'uulu', 's/o', 'd/o', 'a/l', 'a/p'}
HONORIFICS = {'mr', 'mrs', 'ms', 'miss', 'dr', 'prof', 'sir', 'dame', 'lord', 'lady', 'hon', 'rev', 'sheikh',
              'shaikh', 'haji', 'hajji', 'jr', 'sr', 'ii', 'iii', 'esq', 'mx'}
# Equivalent legal-form tokens collapse to a single canonical token, then are excluded from name tokens.
CORPORATE_FORMS = {
    'limited': 'ltd', 'ltd': 'ltd', 'llc': 'llc', 'l l c': 'llc', 'plc': 'plc', 'public limited company': 'plc',
    'incorporated': 'inc', 'inc': 'inc', 'corporation': 'corp', 'corp': 'corp', 'company': 'co', 'co': 'co',
    'gmbh': 'gmbh', 'ag': 'ag', 'sa': 'sa', 'sarl': 'sarl', 'srl': 'srl', 'spa': 'spa', 'bv': 'bv', 'nv': 'nv',
    'oy': 'oy', 'ab': 'ab', 'as': 'as', 'llp': 'llp', 'lp': 'lp', 'pte': 'pte', 'pty': 'pty', 'jsc': 'jsc',
    'ojsc': 'jsc', 'pjsc': 'jsc', 'cjsc': 'jsc', 'ooo': 'llc', 'zao': 'jsc', 'oao': 'jsc', 'kft': 'kft', 'sl': 'sl',
    'holdings': 'holdings', 'holding': 'holdings', 'group': 'group', 'trust': 'trust', 'foundation': 'foundation',
}
# Common given-name variants. Equivalence widens discovery only; it never establishes identity.
VARIANT_GROUPS = [
    {'mohammed', 'muhammad', 'mohamed', 'mohammad', 'muhammed', 'mohamad', 'mehmet', 'mahomed'},
    {'alexander', 'aleksandr', 'alexandr', 'alexandros', 'aleksander', 'alejandro', 'alessandro', 'oleksandr'},
    {'yusuf', 'youssef', 'yousef', 'yosef', 'joseph', 'iosif', 'giuseppe', 'jose'},
    {'ahmed', 'ahmad', 'akhmed', 'ahmet'},
    {'abdullah', 'abdallah', 'abdulla'},
    {'hussein', 'husain', 'hussain', 'husayn', 'hosein', 'hossein'},
    {'george', 'georgios', 'giorgos', 'georgiy', 'georgy', 'jorge', 'giorgio'},
    {'john', 'ioannis', 'giannis', 'yiannis', 'ivan', 'juan', 'giovanni', 'jean', 'johann', 'jan'},
    {'michael', 'michail', 'mikhail', 'michalis', 'miguel', 'michele'},
    {'nicholas', 'nikolaos', 'nikolai', 'nikolay', 'nicolas', 'nicola', 'mykola'},
    {'dmitry', 'dmitri', 'dmitriy', 'dimitri', 'dimitrios'},
    {'sergey', 'sergei', 'serhiy', 'sergio'},
    {'yuri', 'yuriy', 'iurii', 'yury'},
    {'peter', 'petros', 'pyotr', 'petr', 'pedro', 'pietro', 'pierre'},
    {'catherine', 'katherine', 'ekaterina', 'yekaterina', 'aikaterini', 'katerina', 'caterina'},
    {'helen', 'eleni', 'elena', 'yelena', 'olena', 'helena'},
    {'maria', 'mariya', 'mary', 'marie'},
    {'andrew', 'andreas', 'andrei', 'andrey', 'andriy', 'andres'},
    {'constantine', 'konstantinos', 'konstantin', 'kostas'},
    {'vladimir', 'volodymyr', 'wladimir'},
]
VARIANT = {name: min(group) for group in VARIANT_GROUPS for name in group}


def _translit(text: str) -> str:
    t = text
    for k, v in GREEK_DIGRAPHS.items():
        t = t.replace(k, v)
    out = []
    for ch in t:
        out.append(GREEK.get(ch) or CYRILLIC.get(ch) or ARABIC.get(ch) or ch)
    return ''.join(out)


def has_non_latin(text: str) -> bool:
    return any(ord(c) > 0x24F and unicodedata.category(c).startswith('L') for c in str(text or ''))


def fold(value: str) -> str:
    """Casefold, transliterate supported scripts and strip diacritics."""
    v = unicodedata.normalize('NFKC', str(value or '')).casefold()
    v = unicodedata.normalize('NFD', v)
    v = ''.join(c for c in v if not unicodedata.combining(c))
    v = unicodedata.normalize('NFC', v)
    v = _translit(v)
    v = v.replace('ß', 'ss').replace('æ', 'ae').replace('ø', 'o').replace('ł', 'l').replace('đ', 'd').replace('ı', 'i')
    if _anyascii and any(ord(c) > 0x24F for c in v):
        cjk = lambda c: '\u3040' <= c <= '\u9fff' or '\uac00' <= c <= '\ud7af'
        # Ideographs / Hangul syllables are spaced so "北京" -> "bei jing" stays comparable token-by-token.
        v = ''.join((' ' + _anyascii(c) + ' ') if cjk(c) else (_anyascii(c) if ord(c) > 0x24F else c) for c in v).lower()
        v = ' '.join(v.split())
    return v


def normalize_name(value: str) -> str:
    """Backward-compatible simple normaliser (used by the ported list parsers)."""
    v = fold(value)
    return ' '.join(''.join(c if c.isalnum() else ' ' for c in v).split())


def name_tokens(value: str, corporate: bool = False):
    """Return (core tokens, legal-form tokens). Honorifics are dropped for individuals."""
    v = normalize_name(value)
    if not v:
        return [], []
    tokens = v.split()
    forms = []
    if corporate:
        joined = ' ' + ' '.join(tokens) + ' '
        for phrase in sorted((k for k in CORPORATE_FORMS if ' ' in k), key=len, reverse=True):
            if f' {phrase} ' in joined:
                forms.append(CORPORATE_FORMS[phrase])
                joined = joined.replace(f' {phrase} ', ' ')
        tokens = joined.split()
        core = []
        for t in tokens:
            if t in CORPORATE_FORMS:
                forms.append(CORPORATE_FORMS[t])
            elif t not in ('the', 'and'):
                core.append(t)
        return core, forms
    core = [t for t in tokens if t not in HONORIFICS]
    without = [t for t in core if t not in CONNECTORS]
    return (without if len(without) >= 2 else core), forms


def canonical_token(token: str) -> str:
    return VARIANT.get(token, token)


def split_aliases(value) -> list:
    if isinstance(value, (list, tuple)):
        items = value
    else:
        items = re.split(r'[;\n|]', str(value or ''))
    return [x.strip() for x in items if x and x.strip()]
