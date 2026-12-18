import unittest, io
from unittest.mock import patch, MagicMock
from urllib.error import HTTPError
from aml_intel.research import open_web as w

class V09Tests(unittest.TestCase):
    def test_govuk(self):
        r=w.query_source('GOV.UK Search','Example',lambda *_:{'results':[{'title':'Example','link':'/government/news/example','public_timestamp':'2026-01-01'}]})[0]
        self.assertEqual(r['url'],'https://www.gov.uk/government/news/example')
    def test_govuk_reject_external(self):
        with self.assertRaises(ValueError):w.query_source('GOV.UK Search','Example',lambda *_:{'results':[{'title':'Example','link':'//evil.example/x'}]})
    def test_doj(self):
        r=w.query_source('US DOJ Press Releases','Example',lambda *_:{'results':[{'title':'Example','url':'https://justice.gov/example','date':'1723032000'}]})[0]
        self.assertEqual(r['date'],'2024-08-07')
    def test_greek(self):
        def fetch(base,params):
            self.assertIn('sourcelang:greek',params['query']); return {'articles':[]}
        self.assertEqual(w.query_source('GDELT Greek adverse','Example',fetch),[])
    def test_relevance(self):
        self.assertEqual(w.relevance({'title':'Bank Melli Iran branch'},['Bank Melli Iran']),'Name in title')
        self.assertEqual(w.relevance({'title':'unrelated','detail':'Example Corp'},['Example Corp']),'Name in details')
        self.assertEqual(w.relevance({'title':'Exampled'},['Example']),'Other lead')
    def test_disabled(self):
        events=[]
        with patch.object(w,'query_source',return_value=[]) as q:
            w.run(['Example'],'Corporate',lambda e,v:events.append((e,v)),enabled={'Wikidata'})
        q.assert_called_once_with('Wikidata','Example'); self.assertIn(('status',('GDELT News','Skipped — disabled',0)),events)
    def test_retry_429(self):
        opener=MagicMock(); opener.open.side_effect=[HTTPError('https://example.com',429,'',{},None),io.BytesIO(b'{"articles":[]}')]
        with patch.object(w,'build_opener',return_value=opener),patch.object(w.time,'sleep') as sleep:
            self.assertEqual(w.get_json('https://example.com',{}),{'articles':[]});sleep.assert_called_once_with(8)
    def test_long_retry_after(self):
        opener=MagicMock(); opener.open.side_effect=HTTPError('https://example.com',429,'',{'Retry-After':'120'},None)
        with patch.object(w,'build_opener',return_value=opener),patch.object(w.time,'sleep') as sleep:
            with self.assertRaisesRegex(ValueError,'429'):w.get_json('https://example.com',{})
        sleep.assert_not_called();self.assertEqual(opener.open.call_count,1)
    def test_plain_notice(self):
        opener=MagicMock(); opener.open.return_value=io.BytesIO(b'Invalid query syntax')
        with patch.object(w,'build_opener',return_value=opener):
            with self.assertRaisesRegex(ValueError,'Invalid query syntax'):w.get_json('https://example.com',{})
