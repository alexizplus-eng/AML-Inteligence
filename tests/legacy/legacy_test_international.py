import unittest
from aml_intel.screening.lists.international import parse,check_destination,CONFIG
from aml_intel.screening.lists.ofac import search
UN=b'''<CONSOLIDATED_LIST dateGenerated="2026-01-01"><INDIVIDUALS><INDIVIDUAL><REFERENCE_NUMBER>XXi.001</REFERENCE_NUMBER><FIRST_NAME>Demo</FIRST_NAME><SECOND_NAME>Person</SECOND_NAME><INDIVIDUAL_ALIAS><ALIAS_NAME>Other Demo</ALIAS_NAME></INDIVIDUAL_ALIAS></INDIVIDUAL></INDIVIDUALS><ENTITIES><ENTITY><REFERENCE_NUMBER>XXe.001</REFERENCE_NUMBER><FIRST_NAME>Example Company</FIRST_NAME></ENTITY></ENTITIES></CONSOLIDATED_LIST>'''
UK=b'''<SanctionsList><DateGenerated>2026-01-01</DateGenerated><Designation><UniqueID>TEST001</UniqueID><IndividualEntityShip>Entity</IndividualEntityShip><Names><Name><Name6>Example Company</Name6><NameType>Primary Name</NameType></Name><Name><Name6>Alternative Company</Name6><NameType>Alias</NameType></Name></Names><RegimeName>Test</RegimeName></Designation></SanctionsList>'''
class TestInternational(unittest.TestCase):
    def test_un(self):
        entries,date=parse(UN,'UN'); self.assertEqual(len(entries),2); self.assertEqual(date,'2026-01-01'); self.assertEqual(search(entries,['Other Demo'])[0][1].uid,'XXi.001')
    def test_uk(self):
        entries,date=parse(UK,'UK'); self.assertEqual(entries[0].name,'Example Company'); self.assertEqual(search(entries,['Alternative Company'])[0][1].uid,'TEST001')
    def test_missing_name(self):
        with self.assertRaises(ValueError): parse(UK.replace(b'Example Company',b'').replace(b'Alternative Company',b''),'UK')
    def test_bad_xml(self):
        for key in CONFIG:
            with self.assertRaises(ValueError): parse(b'<html/>',key)
    def test_dtd(self):
        with self.assertRaises(ValueError): parse(b'<!DOCTYPE x>'+UN,'UN')
    def test_destinations(self):
        for key,(url,_,__) in CONFIG.items():
            check_destination(key,url)
            for bad in ('https://evil.example/x',url.replace('https:','http:'),url+'x'):
                with self.assertRaises(ValueError): check_destination(key,bad)

    def test_un_azure_xml(self):
        check_destination('UN','https://unsolprodfiles.blob.core.windows.net/public/consolidated.xml?sig=example')
    def test_un_azure_restricted(self):
        for url in ('http://unsolprodfiles.blob.core.windows.net/a.xml',
                    'https://other.blob.core.windows.net/a.xml',
                    'https://unsolprodfiles.blob.core.windows.net.evil.example/a.xml',
                    'https://unsolprodfiles.blob.core.windows.net/a.html',
                    'https://unsolprodfiles.blob.core.windows.net:444/a.xml',
                    'https://user@unsolprodfiles.blob.core.windows.net/a.xml'):
            with self.assertRaises(ValueError): check_destination('UN',url)
        with self.assertRaises(ValueError): check_destination('UK','https://unsolprodfiles.blob.core.windows.net/a.xml')
    def test_redirect_handler(self):
        from aml_intel.screening.lists.international import Redirect
        from urllib.request import Request
        from email.message import Message
        req=Request(CONFIG['UN'][0])
        target='https://unsolprodfiles.blob.core.windows.net/public/consolidated.xml?sig=example'
        self.assertEqual(Redirect('UN').redirect_request(req,None,302,'Found',Message(),target).full_url,target)
        with self.assertRaises(ValueError): Redirect('UN').redirect_request(req,None,302,'Found',Message(),'https://evil.example/x.xml')
