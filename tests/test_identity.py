"""Identity-resolution rules required by the product brief."""
from aml_intel.identity import dates, engine, names, countries


def cand(**attrs):
    return {'attributes': {k: [dict(value=v, page=1, line=i + 1, evidence=f'{k}: {v}') for i, v in enumerate(vs if isinstance(vs, list) else [vs])] for k, vs in attrs.items()}}


def row(a, key):
    return next(r for r in a['attributes'] if r['key'] == key)


P = dict(subject_type='individual', full_name='John Michael Example', dob='1970-02-20', nationalities='British', residence_country='Cyprus')


def test_identical_name_alone_never_strong():
    a = engine.assess(dict(subject_type='individual', full_name='John Example'), cand(name='John Example'))
    assert row(a, 'name')['status_key'] == 'exact'
    assert a['preliminary']['key'] == 'insufficient'


def test_name_plus_full_dob_is_strong_but_review_required():
    a = engine.assess(P, cand(name='EXAMPLE, John Michael', dob='20 Feb 1970'))
    assert a['preliminary']['key'] == 'strong'
    assert 'review required' in a['preliminary']['label']


def test_missing_is_not_contradictory():
    a = engine.assess(P, cand(name='John Example'))
    assert row(a, 'dob')['status_key'] == 'missing'
    assert not a['contradictory']


def test_nationality_difference_does_not_exclude():
    a = engine.assess(P, cand(name='John Michael Example', nationality='Cypriot'))
    assert row(a, 'nationality')['status_key'] == 'verify'
    assert a['preliminary']['key'] != 'conflicting'


def test_residence_difference_does_not_exclude():
    a = engine.assess(P, cand(name='John Michael Example', residence='United Kingdom'))
    assert row(a, 'residence')['status_key'] == 'verify'
    assert a['preliminary']['key'] != 'conflicting'


def test_dob_conflict_is_conflicting_not_excluded():
    a = engine.assess(P, cand(name='John Michael Example', dob='1985-06-15'))
    assert row(a, 'dob')['status_key'] == 'contradictory'
    assert a['preliminary']['key'] == 'conflicting'
    assert 'Not an exclusion' in a['preliminary']['rationale']


def test_associations_are_context_only():
    a = engine.assess(P, cand(name='Jane Other', associations='John Michael Example (brother)'))
    ctx = {c['key']: c for c in a['context']}
    assert 'associations' in ctx and 'not evidence' in ctx['associations']['explanation']
    assert a['preliminary']['key'] == 'insufficient'


def test_provider_score_is_not_probability():
    a = engine.assess(P, cand(name='John Michael Example', provider_score='99'))
    ctx = {c['key']: c for c in a['context']}
    assert 'not a calibrated probability' in ctx['provider_score']['explanation']


def test_source_dates_never_used_as_dob():
    a = engine.assess(P, cand(name='John Michael Example', source_dates='1970-02-20'))
    assert row(a, 'dob')['status_key'] == 'missing'


def test_partial_and_ambiguous_dates():
    assert dates.compare(dates.parse('1970'), dates.parse('1970-02-20'))[0] == 'partial'
    assert dates.compare(dates.parse('02/1970'), dates.parse('20/02/1970'))[0] == 'partial'
    assert dates.compare(dates.parse('03/04/1980'), dates.parse('1980-04-03'))[0] == 'verify'  # day/month ambiguous
    assert dates.compare(dates.parse('1980-04-03'), dates.parse('1980-03-04'))[0] == 'variation'
    assert dates.compare(dates.parse('circa 1969'), dates.parse('1970'))[0] == 'variation'
    assert dates.compare(dates.parse('1970-01-01'), dates.parse('1971-01-01'))[0] == 'contradictory'
    assert dates.parse('not a date').year is None


def test_name_variants_transliteration_order_accents():
    assert names.compare_pair('Mohammed Al Hassan', 'Muhammad Al-Hassan')['key'] == 'variation'
    assert names.compare_pair('Γιώργος Παπαδόπουλος', 'Giorgos Papadopoulos')['key'] == 'exact'
    assert names.compare_pair('Сергей Иванов', 'Sergey Ivanov')['key'] in ('exact', 'variation')
    assert names.compare_pair('Ivanov Sergey', 'Sergey Ivanov')['key'] == 'exact'
    assert names.compare_pair('José Müller', 'Jose Muller')['key'] == 'exact'
    assert names.compare_pair('John Example', 'John Michael Example')['key'] == 'partial'
    assert names.compare_pair('John Example', 'Mary Different')['key'] == 'contradictory'


def test_corporate_suffix_and_identifiers():
    assert names.compare_pair('Example Trading Limited', 'EXAMPLE TRADING LTD', corporate=True)['key'] == 'exact'
    assert names.compare_pair('Example Trading Ltd', 'Example Trading PLC', corporate=True)['key'] == 'partial'
    assert engine.lei_valid('5493001KJTIIGC8Y1R12')
    assert not engine.lei_valid('5493001KJTIIGC8Y1R13')
    corp = dict(subject_type='corporate', full_name='Example Trading Ltd', registration_number='HE 12345', lei='5493001KJTIIGC8Y1R12')
    a = engine.assess(corp, cand(name='EXAMPLE TRADING LIMITED', registration_number='HE12345'))
    assert row(a, 'registration_number')['status_key'] == 'exact'
    assert a['preliminary']['key'] == 'strong'
    b = engine.assess(corp, cand(name='Example Trading Ltd', lei='529900T8BM49AURSDO55'))
    assert row(b, 'lei')['status_key'] == 'contradictory' and b['preliminary']['key'] == 'conflicting'


def test_entity_type_mismatch_is_conflicting():
    a = engine.assess(P, cand(name='John Michael Example', entity_type='Entity'))
    assert row(a, 'entity_type')['status_key'] == 'contradictory'


def test_countries():
    assert countries.to_code('British') == 'GB' and countries.to_code('GBR') == 'GB'
    assert countries.to_code('Cypriot') == countries.to_code('Republic of Cyprus') == 'CY'
    assert countries.to_code('Atlantis') is None


def test_verification_steps_present_and_disclaimer():
    a = engine.assess(P, cand(name='John Example'))
    assert a['verification_steps'] and 'not an identity decision' in a['disclaimer']
