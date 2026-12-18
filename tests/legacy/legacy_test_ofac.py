import unittest
from aml_intel.screening.lists.ofac import parse_xml, search, check_destination, OfficialRedirect, process
from urllib.request import Request
from unittest.mock import patch
import tempfile
from pathlib import Path
from aml_intel.screening.lists import ofac

SAMPLE = b'''<sdnList xmlns="urn:test"><publshInformation><Publish_Date>01/01/2026</Publish_Date><Record_Count>1</Record_Count></publshInformation><sdnEntry><uid>123</uid><firstName>Example</firstName><lastName>Person</lastName><sdnType>Individual</sdnType><akaList><aka><lastName>Alias Demo</lastName></aka></akaList><programList><program>TEST</program></programList></sdnEntry></sdnList>'''

class TestOFAC(unittest.TestCase):
    def test_primary(self):
        entries, date = parse_xml(SAMPLE)
        self.assertEqual(date, '01/01/2026')
        self.assertEqual(search(entries,['Person Example'])[0][0], 1)
    def test_alias(self):
        self.assertEqual(search(parse_xml(SAMPLE)[0], ['Alias Demo'])[0][1].uid, '123')
    def test_no_candidate(self):
        self.assertEqual(search(parse_xml(SAMPLE)[0], ['Totally Different']), [])
    def test_bad_source(self):
        with self.assertRaises(ValueError): parse_xml(b'<html/>')
    def test_count(self):
        with self.assertRaises(ValueError): parse_xml(SAMPLE.replace(b'<Record_Count>1', b'<Record_Count>2'))

    def test_allowed_destinations(self):
        for host in ofac.OFFICIAL_HOSTS:
            check_destination('https://' + host + '/file.xml')
    def test_reject_untrusted_destinations(self):
        for url in ('https://evil.example/SDN.XML', 'http://ofac.treasury.gov/a', 'https://ofac.treasury.gov.evil.example/a', 'https://ofac.treasury.gov@evil.example/a', 'https://ofac.treasury.gov:8080/a'):
            with self.assertRaises(ValueError): check_destination(url)
    def test_redirect_rejected_before_following(self):
        with self.assertRaisesRegex(ValueError, 'evil.example'):
            OfficialRedirect().redirect_request(Request(ofac.DATA_URL), None, 302, 'Found', {}, 'https://evil.example/a')
    def test_small_list_fails_closed(self):
        with self.assertRaisesRegex(ValueError, 'small SDN'):
            process(SAMPLE, ['Example Person'], 'test.xml', 'manual')
    def test_manual_import_labels_provenance(self):
        entries = parse_xml(SAMPLE)[0] * 1000
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'SDN.XML'
            path.write_bytes(SAMPLE)
            with patch('aml_intel.screening.lists.ofac.parse_xml', return_value=(entries, '01/01/2026')):
                hits, meta = ofac.run_local(['Example Person'], path)
                self.assertEqual(len(hits), 1000)
                self.assertIn('not independently verified', meta['mode'])
                self.assertEqual(meta['source'], 'SDN.XML')
    def test_reject_dtd(self):
        with self.assertRaisesRegex(ValueError, 'DTD'):
            process(b'<!DOCTYPE sdnList>' + SAMPLE, ['Example Person'], 'test.xml', 'manual')

    def test_sls_cloud_redirect_allowed(self):
        url = 'https://' + ofac.SLS_CLOUD_HOST + '/Published/id/date/id/SDN.XML?X-Amz-Signature=example'
        check_destination(url)
        redirected = OfficialRedirect().redirect_request(Request(ofac.DATA_URL), None, 302, 'Found', {}, url)
        self.assertEqual(redirected.full_url, url)

    def test_cloud_restricted(self):
        host = ofac.SLS_CLOUD_HOST
        for url in (f'https://{host}/Published/id/CONSOLIDATED.XML', f'https://{host}/other/SDN.XML', f'https://{host}.evil.example/Published/id/SDN.XML', f'http://{host}/Published/id/SDN.XML', 'https://other.s3.us-gov-west-1.amazonaws.com/Published/id/SDN.XML', f'https://{host}/Published/../SDN.XML'):
            with self.subTest(url=url), self.assertRaises(ValueError):
                check_destination(url)
