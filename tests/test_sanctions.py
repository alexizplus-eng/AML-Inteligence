"""Sanctions screening: cache, local matching, failures never mean clearance, bulk and monitoring."""
from unittest.mock import patch

import pytest

from aml_intel import bulk
from aml_intel.screening import sanctions
from helpers import services


def ofac_xml(extra=b'', n=1200):
    filler = b''.join(b'<sdnEntry><uid>%d</uid><lastName>Filler Entity %d</lastName><sdnType>Entity</sdnType></sdnEntry>' % (i, i) for i in range(10, 10 + n))
    target = (b'<sdnEntry><uid>1</uid><firstName>Ivan</firstName><lastName>Petrovski</lastName><sdnType>Individual</sdnType>'
              b'<programList><program>TEST-PROG</program></programList><akaList><aka><firstName>Ivan</firstName><lastName>Petrovsky</lastName></aka></akaList>'
              b'<dateOfBirthList><dateOfBirthItem><dateOfBirth>12 Mar 1961</dateOfBirth></dateOfBirthItem></dateOfBirthList>'
              b'<nationalityList><nationality><country>Russia</country></nationality></nationalityList></sdnEntry>')
    count = n + 1 + extra.count(b'<sdnEntry>')
    return (b'<sdnList xmlns="urn:x"><publshInformation><Publish_Date>01/12/2026</Publish_Date><Record_Count>%d</Record_Count></publshInformation>' % count
            + target + filler + extra + b'</sdnList>')


@pytest.fixture
def data_dir(tmp_path):
    sanctions._cache.clear()
    return tmp_path


def test_import_and_screen_hit_with_identity_assessment(data_dir):
    services(data_dir)
    m = sanctions.store(data_dir, 'OFAC', ofac_xml(), 'SDN.XML', 'Manual XML import')
    assert m['count'] == 1201 and len(m['sha256']) == 64
    with patch('aml_intel.screening.sanctions._download', side_effect=OSError('blocked')):
        r = sanctions.screen(data_dir, dict(subject_type='individual', full_name='Petrovsky Ivan', dob='1961-03-12'), ['OFAC'], offline=False)
    assert r['complete'] and len(r['results']) == 1
    hit = r['results'][0]
    assert hit['uid'] == '1' and hit['assessment']['preliminary']['key'] == 'strong'
    assert 'Completed' in r['sources']['OFAC']['status']


def test_unavailable_source_is_incomplete_never_clear(data_dir):
    services(data_dir)
    with patch('aml_intel.screening.sanctions._download', side_effect=OSError('network down')):
        r = sanctions.screen(data_dir, dict(subject_type='individual', full_name='Nobody Example'), ['OFAC', 'UN'])
    assert not r['complete'] and r['results'] == []
    assert r['sources']['OFAC']['status'] == 'Unavailable'
    assert 'INCOMPLETE' in r['summary'] and 'do not mean the customer is cleared' in r['summary']


def test_cache_tamper_detected(data_dir):
    services(data_dir)
    sanctions.store(data_dir, 'OFAC', ofac_xml(), 'SDN.XML', 'Manual XML import')
    sanctions._cache.clear()
    (data_dir / 'lists' / 'OFAC.xml').write_bytes(ofac_xml(n=1300))
    with pytest.raises(ValueError, match='SHA-256'):
        sanctions.load(data_dir, 'OFAC', offline=True)


def test_rejects_small_or_unsafe_lists(data_dir):
    with pytest.raises(ValueError):
        sanctions.store(data_dir, 'OFAC', ofac_xml(n=5), 'x', 'manual')
    with pytest.raises(ValueError):
        sanctions.store(data_dir, 'OFAC', b'<!DOCTYPE x [<!ENTITY a "b">]>' + ofac_xml(), 'x', 'manual')


def test_bulk_csv_and_duplicates(data_dir):
    services(data_dir)
    sanctions.store(data_dir, 'OFAC', ofac_xml(), 'SDN.XML', 'manual')
    csv = b'name,type,dob\nIvan Petrovski,Individual,1961-03-12\nIvan Petrovski,Individual,1961-03-12\nClean Name,Individual,\n,Individual,\n'
    rows, errors = bulk.read_rows('b.csv', csv)
    assert len(rows) == 3 and errors[0]['row'] == 5 and rows[1]['duplicate_of'] == 2
    res = bulk.run_bulk(data_dir, rows, 0.85, offline=True)
    assert len(res[0]['hits']) == 1 and res[1]['status'].startswith('Duplicate') and res[2]['status'] == 'Incomplete coverage'
    out, ctype = bulk.export(res, 'xlsx')
    assert out[:2] == b'PK'


def test_monitoring_records_differences(data_dir):
    svc = services(data_dir)
    cid = svc.create_case(dict(full_name='Ivan Petrovski', dob='1961-03-12'))['id']
    svc.set_case_meta(cid, review_due='2000-01-01')
    sanctions.store(data_dir, 'OFAC', ofac_xml(n=1200), 'SDN.XML', 'manual')
    first = bulk.rescreen(svc, offline=True)
    assert first['cases'] == 1
    extra = b'<sdnEntry><uid>2</uid><firstName>Ivan</firstName><lastName>Petrovskiy</lastName><sdnType>Individual</sdnType></sdnEntry>'
    sanctions.store(data_dir, 'OFAC', ofac_xml(extra, n=1199), 'SDN.XML', 'manual')
    second = bulk.rescreen(svc, offline=True)
    assert second['alerts'] and second['alerts'][0]['new'] == [dict(source='OFAC', uid='2')]
    third = bulk.rescreen(svc, offline=True)
    assert not third['alerts']  # no duplicate alerts
