"""Deterministic, explainable identity-resolution engine.

Design rules (enforced in code and covered by tests):
* An identical name alone never produces "Strong identity evidence".
* Missing information is reported as missing, never as contradictory.
* Nationality / residence differences are flagged for verification and never exclude a candidate.
* Reported associations are context only and never treated as the same identity.
* Provider match scores are displayed as provider similarity scores, never as identity probability.
* The output is a *preliminary assessment*; it never sets the analyst decision.
"""
import re

from . import provider_check
from . import countries, dates, names
from .normalize import split_aliases, normalize_name

METHOD_VERSION = 'Deterministic identity rules v1.0'

STATUS = {
    'exact': 'Exact agreement',
    'partial': 'Partial agreement',
    'variation': 'Possible variation',
    'contradictory': 'Contradictory information',
    'missing': 'Missing information',
    'not_comparable': 'Not comparable',
    'verify': 'Requires verification',
}

PRELIMINARY = {
    'strong': 'Strong identity evidence — review required',
    'possible': 'Possible identity match',
    'conflicting': 'Conflicting identity evidence',
    'insufficient': 'Insufficient information',
}

# label, customer key(s), candidate key, strength
INDIVIDUAL_SPEC = [
    ('Name / aliases', 'name', 'name', 'name'),
    ('Entity type', 'subject_type', 'entity_type', 'strong'),
    ('Date of birth', 'dob', 'dob', 'strong'),
    ('Place of birth', 'place_of_birth', 'place_of_birth', 'weak'),
    ('Nationality / citizenship', 'nationalities', 'nationality', 'weak'),
    ('Country of residence', 'residence_country', 'residence', 'weak'),
    ('Gender', 'gender', 'gender', 'weak'),
    ('Occupation / employer', 'occupation', 'occupation', 'weak'),
    ('Identification number', 'id_numbers', 'id_number', 'strong'),
]
CORPORATE_SPEC = [
    ('Name / trading names', 'name', 'name', 'name'),
    ('Entity type', 'subject_type', 'entity_type', 'strong'),
    ('Registration number', 'registration_number', 'registration_number', 'strong'),
    ('Legal Entity Identifier (LEI)', 'lei', 'lei', 'strong'),
    ('Incorporation date', 'incorporation_date', 'incorporation_date', 'strong'),
    ('Jurisdiction', 'jurisdiction', 'jurisdiction', 'weak'),
    ('Registered address country', 'residence_country', 'residence', 'weak'),
    ('Business activity', 'occupation', 'occupation', 'weak'),
]

TYPE_MAP = {'individual': 'individual', 'person': 'individual', 'natural person': 'individual', 'private individual': 'individual',
            'corporate': 'corporate', 'entity': 'corporate', 'enterprise': 'corporate', 'company': 'corporate', 'organisation': 'corporate',
            'organization': 'corporate', 'legal entity': 'corporate', 'business': 'corporate', 'vessel': 'vessel', 'aircraft': 'aircraft'}
GENDER_MAP = {'m': 'male', 'male': 'male', 'man': 'male', 'f': 'female', 'female': 'female', 'woman': 'female'}


def lei_valid(lei: str) -> bool:
    lei = re.sub(r'\s', '', str(lei or '')).upper()
    if not re.fullmatch(r'[A-Z0-9]{18}\d{2}', lei):
        return False
    digits = ''.join(str(int(c, 36)) for c in lei)
    return int(digits) % 97 == 1


def _vals(candidate, key):
    """Candidate attribute values (list of dicts with value/page/line/evidence)."""
    return [v for v in candidate.get('attributes', {}).get(key, []) if str(v.get('value', '')).strip()]


def _customer_values(profile, key):
    if key == 'name':
        out, seen = [], set()
        for x in [profile.get('full_name'), profile.get('maiden_name'),
                  ' '.join(x for x in [profile.get('first_name'), profile.get('middle_name'), profile.get('last_name')] if x),
                  *split_aliases(profile.get('aliases'))]:
            k = normalize_name(x or '')
            if k and k not in seen:
                seen.add(k)
                out.append(str(x).strip())
        return out
    if key == 'nationalities':
        return split_aliases(profile.get('nationalities'))
    if key == 'id_numbers':
        return [f"{i.get('type', '')}: {i.get('number', '')}" for i in profile.get('id_numbers') or [] if i.get('number')]
    v = profile.get(key)
    if key == 'occupation' and profile.get('employer'):
        v = ' / '.join(x for x in [v, profile.get('employer')] if x)
    return [str(v).strip()] if v and str(v).strip() else []


def _row(label, key, strength, customer, candidate_vals, status_key, explanation):
    return dict(label=label, key=key, strength=strength, customer_value='; '.join(customer),
                candidate_values=[v['value'] for v in candidate_vals], status_key=status_key, status=STATUS[status_key],
                explanation=explanation,
                evidence=[{k: v.get(k) for k in ('page', 'line', 'evidence', 'source', 'document') if v.get(k) is not None} for v in candidate_vals])


def _best(results):
    order = ['exact', 'partial', 'variation', 'verify', 'contradictory']
    return min(results, key=lambda r: order.index(r[0]))


def _compare_field(key, customer, cand, profile, corporate):
    """Return (status_key, explanation) for one attribute that has values on both sides."""
    cvals = [v['value'] for v in cand]
    if key == 'name':
        r = names.compare_names(customer, cvals, corporate)
        expl = f"{r['note']} Best pair: “{r['customer_value']}” ↔ “{r['candidate_value']}” (string similarity {r['score']:.2f}; not an identity probability)."
        return r['key'], expl, r['score']
    if key == 'subject_type':
        a = TYPE_MAP.get(normalize_name(customer[0]))
        bs = {TYPE_MAP.get(normalize_name(v)) for v in cvals} - {None}
        if not a or not bs:
            return 'not_comparable', 'Entity type wording not recognised.', None
        return ('exact', 'Same entity type.', None) if a in bs else ('contradictory', 'Different entity type (e.g. individual vs company).', None)
    if key in ('dob', 'incorporation_date'):
        a = dates.parse(customer[0])
        results = [dates.compare(a, dates.parse(v)) for v in cvals]
        k, e = _best(results)
        if len(cvals) > 1:
            e += f' Source lists {len(cvals)} dates; best agreement shown.'
        return k, e, None
    if key in ('nationalities', 'jurisdiction', 'residence'):
        a = {countries.canonical(x) for x in customer}
        b = {countries.canonical(x) for x in cvals}
        if a & b:
            if a == b:
                return 'exact', 'Same country reported.', None
            return 'partial', 'At least one country overlaps; other reported countries differ.', None
        return 'verify', 'Different countries reported. Dual nationality, relocation or source error are possible — this does not exclude the candidate.', None
    if key == 'residence_country':
        a = {countries.canonical(x) for x in customer}
        b = {countries.canonical(x) for x in cvals}
        if a & b:
            return 'exact', 'Same country reported.', None
        return 'verify', 'Different countries reported. Relocation or multiple addresses are possible — this does not exclude the candidate.', None
    if key == 'gender':
        a = GENDER_MAP.get(normalize_name(customer[0]))
        bs = {GENDER_MAP.get(normalize_name(v)) for v in cvals} - {None}
        if not a or not bs:
            return 'not_comparable', 'Gender wording not recognised.', None
        return ('exact', 'Same gender reported.', None) if a in bs else ('contradictory', 'Different gender reported (weak indicator; check for data-entry error).', None)
    if key == 'lei':
        a = re.sub(r'\s', '', customer[0]).upper()
        bs = {re.sub(r'\s', '', v).upper() for v in cvals}
        note = '' if lei_valid(a) else ' Customer LEI fails the ISO 17442 checksum — verify the input.'
        if a in bs:
            return 'exact', 'Identical LEI.' + note, None
        return 'contradictory', 'Different LEIs reported.' + note, None
    if key in ('registration_number', 'id_numbers', 'id_number'):
        norm = lambda x: re.sub(r'[^0-9a-z]', '', normalize_name(x.split(':', 1)[-1]))
        a = {norm(x) for x in customer} - {''}
        b = {norm(x) for x in cvals} - {''}
        if a & b:
            return 'exact', 'Identical identifier after removing spaces and punctuation. Confirm the issuing registry/country.', None
        if {x.lstrip('0') for x in a} & {x.lstrip('0') for x in b}:
            return 'variation', 'Identifiers differ only by leading zeros.', None
        return 'contradictory', 'Different identifiers reported. Confirm that both refer to the same registry or document type.', None
    if key in ('place_of_birth',):
        a = {normalize_name(x) for x in customer}
        b = {normalize_name(x) for x in cvals}
        if a & b:
            return 'exact', 'Same place reported.', None
        if any(x in y or y in x for x in a for y in b):
            return 'partial', 'One place description contains the other.', None
        return 'verify', 'Different places reported; check spelling, transliteration and administrative level.', None
    if key == 'occupation':
        a = set(' '.join(normalize_name(x) for x in customer).split())
        b = set(' '.join(normalize_name(x) for x in cvals).split())
        stop = {'of', 'and', 'the', 'a', 'in', 'at', 'for'}
        if (a - stop) & (b - stop):
            return 'partial', 'Some occupation/business wording overlaps (free text; weak indicator).', None
        return 'not_comparable', 'Free-text occupation descriptions differ; occupations change over time.', None
    return 'not_comparable', 'No comparison rule for this attribute.', None


def assess(profile: dict, candidate: dict) -> dict:
    corporate = str(profile.get('subject_type', '')).lower() == 'corporate'
    spec = CORPORATE_SPEC if corporate else INDIVIDUAL_SPEC
    rows = []
    name_score = 0.0
    for label, ckey, kkey, strength in spec:
        customer = _customer_values(profile, ckey)
        if ckey == 'subject_type':
            customer = [profile.get('subject_type', '')] if profile.get('subject_type') else []
        cand = _vals(candidate, kkey)
        if kkey == 'name':
            cand = cand + _vals(candidate, 'aliases')
        if kkey == 'residence' and not cand:
            cand = _vals(candidate, 'address_country')
        if not customer and not cand:
            rows.append(_row(label, kkey, strength, customer, cand, 'missing', 'Not supplied by the customer profile or the source.'))
            continue
        if not customer:
            rows.append(_row(label, kkey, strength, customer, cand, 'missing', 'Not supplied in the customer profile — obtain from KYC records to compare.'))
            continue
        if not cand:
            rows.append(_row(label, kkey, strength, customer, cand, 'missing', 'Not reported for this candidate by the source.'))
            continue
        k, expl, score = _compare_field(ckey, customer, cand, profile, corporate)
        if kkey == 'name':
            name_score = score or 0.0
        rows.append(_row(label, kkey, strength, customer, cand, k, expl))

    # Context-only attributes: never used to establish identity.
    context = []
    for key, label in (('associations', 'Reported associations'), ('reason_listed', 'Reason listed'), ('risk_category', 'Risk category'),
                       ('source_dates', 'Source / record dates'), ('provider_score', 'Provider similarity score')):
        vals = _vals(candidate, key)
        if vals:
            note = {
                'associations': 'Context only — an association with another person or entity is not evidence that they share an identity.',
                'source_dates': 'Profile / listing / update dates. These are never interpreted as a date of birth.',
                'provider_score': "The screening provider's own similarity score. It is not a calibrated probability of identity.",
            }.get(key, 'Context from the screening provider; verify against the original record.')
            context.append(dict(label=label, key=key, values=[v['value'] for v in vals], explanation=note,
                                evidence=[{k: v.get(k) for k in ('page', 'line', 'evidence') if v.get(k) is not None} for v in vals]))

    supporting, contradictory, missing, ambiguous = [], [], [], []
    for r in rows:
        line = f"{r['label']}: {r['status']} — {r['explanation']}"
        if r['status_key'] in ('exact', 'partial'):
            supporting.append(line)
        elif r['status_key'] == 'contradictory':
            contradictory.append(line)
        elif r['status_key'] == 'missing':
            missing.append(line)
        else:
            ambiguous.append(line)

    by_key = {r['key']: r for r in rows}
    name_row = by_key.get('name')
    name_ok = name_row and name_row['status_key'] in ('exact', 'partial', 'variation')
    strong_exact = [r for r in rows if r['strength'] == 'strong' and r['key'] != 'entity_type' and r['status_key'] == 'exact']
    strong_partial = [r for r in rows if r['strength'] == 'strong' and r['key'] != 'entity_type' and r['status_key'] in ('partial', 'variation')]
    strong_conflict = [r for r in rows if r['strength'] == 'strong' and r['status_key'] == 'contradictory']
    weak_support = [r for r in rows if r['strength'] == 'weak' and r['status_key'] in ('exact', 'partial')]
    compared_strong = [r for r in rows if r['strength'] == 'strong' and r['key'] != 'entity_type' and r['status_key'] != 'missing']

    if strong_conflict:
        pk = 'conflicting'
        why = 'Strong identifier(s) conflict: ' + ', '.join(r['label'] for r in strong_conflict) + '. Not an exclusion — confirm against original records.'
    elif name_ok and strong_exact:
        pk = 'strong'
        why = 'Name agreement plus matching strong identifier(s): ' + ', '.join(r['label'] for r in strong_exact) + '. Analyst verification is still required.'
    elif name_ok and (strong_partial or len(weak_support) >= 2):
        pk = 'possible'
        why = 'Name agreement with partial strong evidence or several weak indicators; no strong identifier fully confirmed.'
    elif name_ok and not compared_strong:
        pk = 'insufficient'
        why = 'Name agreement only — no strong identifier available on both sides. A name alone never establishes identity.'
    elif name_ok:
        pk = 'possible'
        why = 'Name agreement; remaining identifiers are inconclusive.'
    else:
        pk = 'insufficient'
        why = 'Name does not clearly agree and no strong identifier confirms the candidate.'

    steps = []
    if not corporate:
        if by_key.get('dob', {}).get('status_key') in ('missing', 'verify', 'partial', 'variation'):
            steps.append('Confirm the full date of birth from the customer’s verified identity document and compare it with the source record.')
        if by_key.get('nationality', {}).get('status_key') in ('verify', 'missing'):
            steps.append('Check all nationalities/citizenships held by the customer (passport, ID card, KYC questionnaire).')
        if by_key.get('id_number', {}).get('status_key') == 'missing':
            steps.append('If the source record lists a passport or national ID number, compare it with the customer’s documents.')
        if by_key.get('place_of_birth', {}).get('status_key') == 'missing':
            steps.append('Obtain place of birth where the source provides it — it is a useful differentiator for common names.')
    else:
        if by_key.get('registration_number', {}).get('status_key') in ('missing', 'contradictory', 'variation'):
            steps.append('Verify the company registration number in the official registry of the stated jurisdiction.')
        if by_key.get('lei', {}).get('status_key') in ('missing', 'contradictory'):
            steps.append('Look up the LEI in GLEIF and compare legal name, jurisdiction and registration authority.')
        steps.append('Review directors, shareholders and UBOs against the source record where available.')
    occ = by_key.get('occupation')
    if occ and occ['status_key'] == 'missing' and occ['candidate_values']:
        steps.append(f"Verify the customer's occupation and employment history: the listed subject is reported as “{'; '.join(occ['candidate_values'])[:80]}”. "
                     'A clear difference or match here is often decisive when the date of birth is year-only.')
    if by_key.get('dob', {}).get('status_key') == 'partial':
        steps.append('The source gives only a partial date of birth: confirm the full date from the customer’s ID document and compare it with any full date in the source articles.')
    if name_row and name_row['status_key'] in ('variation', 'verify'):
        steps.append('Confirm the name spelling/transliteration against the original-script name on the identity document.')
    if any(c['key'] == 'associations' for c in context):
        steps.append('Treat reported associations as context only; do not attribute the associate’s profile to the customer.')
    steps.append('Open the original screening report page(s) and check that every extracted value belongs to this candidate.')
    if pk == 'strong':
        steps.append('Escalate according to internal procedure; the final decision requires an authorised analyst.')

    return dict(
        method=METHOD_VERSION,
        attributes=rows,
        context=context,
        name_similarity=round(name_score, 3),
        supporting=supporting, contradictory=contradictory, missing=missing, ambiguous=ambiguous,
        verification_steps=list(dict.fromkeys(steps)),
        preliminary=dict(key=pk, label=PRELIMINARY[pk], rationale=why),
        provider_check=provider_check.check(profile, candidate),
        disclaimer='Preliminary, rule-based assessment of reported attributes. It is not an identity decision, '
                   'not a probability and does not clear or confirm any customer.',
    )
