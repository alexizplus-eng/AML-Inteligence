import unittest
from aml_intel.screening.lists.international import parse,check_destination,CONFIG
from aml_intel.screening.lists.ofac import search
EU=b'''<export xmlns="http://eu.europa.ec/fpi/fsd/export" generationDate="2026-01-01T10:00:00"><sanctionEntity logicalId="123" euReferenceNumber="EU.TEST.1"><subjectType code="enterprise"/><nameAlias wholeName="Example Bank" strong="true"/><nameAlias wholeName="Example Alternative Bank" strong="false"/><regulation programme="TEST" publicationUrl="https://eur-lex.europa.eu/example"/><remark>Example note</remark></sanctionEntity><sanctionEntity logicalId="124"><subjectType code="person"/><nameAlias firstName="Example" lastName="Person"/></sanctionEntity></export>'''
class TestEU(unittest.TestCase):
    def test_parse(self):
        entries,date=parse(EU,'EU'); self.assertEqual(len(entries),2); self.assertEqual(date,'2026-01-01T10:00:00'); self.assertEqual(entries[0].uid,'EU.TEST.1'); self.assertEqual(entries[0].kind,'Entity'); self.assertEqual(entries[1].name,'Example Person'); self.assertEqual(entries[0].programs,('TEST',)); self.assertIn('https://eur-lex.europa.eu/example',entries[0].remarks)
    def test_alias(self):
        entries,_=parse(EU,'EU'); self.assertEqual(search(entries,['Example Alternative Bank'])[0][0],1.0); self.assertEqual(search(entries,['Example Alternative Bank'])[0][1].uid,'EU.TEST.1')
    def test_missing_name(self):
        with self.assertRaises(ValueError): parse(EU.replace(b'firstName="Example" lastName="Person"',b''),'EU')
    def test_duplicate(self):
        with self.assertRaises(ValueError): parse(EU.replace(b'logicalId="124"',b'logicalId="124" euReferenceNumber="EU.TEST.1"'),'EU')
    def test_dtd(self):
        with self.assertRaises(ValueError): parse(b'<!DOCTYPE x>'+EU,'EU')
    def test_url(self):
        url=CONFIG['EU'][0]; check_destination('EU',url)
        for bad in (url.replace('webgate.ec.europa.eu','evil.example'),url.replace('https:','http:'),url+'&other=x',url.replace('/content','/other')):
            with self.assertRaises(ValueError): check_destination('EU',bad)
