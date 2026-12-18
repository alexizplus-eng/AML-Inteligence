import unittest
from unittest.mock import patch
from urllib.parse import urlsplit, parse_qs
from aml_intel.research import open_web as w

class ResearchTests(unittest.TestCase):
    def test_engines(self):
        for engine,(_,key,_) in w.ENGINES.items():
            url=w.search_link(engine,'Example & Co','Financial crime')
            self.assertTrue(w.valid_url(url)); self.assertIn('"Example & Co"',parse_qs(urlsplit(url).query)[key][0])
    def test_unsafe(self):
        for url in ['javascript:alert(1)','file:///etc/passwd','https://user:pass@example.com','https://example.com/\nabc',None]:self.assertFalse(w.valid_url(url))
    def test_gdelt(self):
        def fetch(base,params):
            self.assertIn('fraud',params['query']); return {'articles':[{'title':'Test news','url':'https://example.org/article','seendate':'20261207T090000Z'}]}
        r=w.query_source('GDELT Adverse','Test Corp',fetch)[0];self.assertEqual(r['classification'],'Unverified discovery lead');self.assertIn('not publication',r['date_type'])
    def test_wikidata(self):
        r=w.query_source('Wikidata','Example',lambda *_:{'search':[{'id':'Q123','label':'Test','description':'Example'}]});self.assertEqual(r[0]['url'],'https://www.wikidata.org/wiki/Q123')
    def test_wikipedia(self):
        r=w.query_source('Wikipedia EL','Example',lambda *_:{'query':{'search':[{'title':'Test','pageid':123}]}});self.assertEqual(r[0]['url'],'https://el.wikipedia.org/?curid=123')
    def test_gleif(self):
        r=w.query_source('GLEIF','Example',lambda *_:{'data':[{'attributes':{'lei':'12345678901234567890','entity':{'legalName':{'name':'Test'}}}}]});self.assertIn('12345678901234567890',r[0]['url'])
    def test_register(self):
        r=w.query_source('US Federal Register','Example',lambda *_:{'results':[{'title':'Test','html_url':'https://example.com','publication_date':'2025-01-01'}]});self.assertEqual(r[0]['date_type'],'Publication date')
    def test_bad_schema(self):
        with self.assertRaises(ValueError):w.query_source('GDELT News','Example',lambda *_:{'message':'error'})
    def test_empty(self):
        self.assertEqual(w.query_source('GDELT News','Example',lambda *_:{'articles':[]}),[])
    def test_partial(self):
        events=[]
        def q(s,n):
            if n=='Bad':raise ValueError('failed')
            return [w.lead(s,'Test','https://example.com',n)]
        with patch.object(w,'query_source',q),patch.object(w,'paced_wait',return_value=False):
            w.run(['Good','Bad'],'Individual',lambda e,v:events.append((e,v)))
        self.assertIn(('status',('GLEIF','Skipped — corporate only',0)),events)
        self.assertIn(('status',('Wikidata','Partial — errors',1)),events)
        self.assertEqual(events[-1],('done',None))
