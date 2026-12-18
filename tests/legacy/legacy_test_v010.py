import unittest
from threading import Event, Barrier, Lock
from unittest.mock import patch
from aml_intel.research import open_web as w

class V010Tests(unittest.TestCase):
    def test_short_alias(self):
        self.assertEqual(w.research_names(['Bank Melli Iran','Bank Melli','BMI']),['Bank Melli Iran','Bank Melli'])
        self.assertEqual(w.research_names(['IBM','I.B.M.']),['IBM'])
        self.assertFalse(w.short_alias('Bank Melli'))
    def test_cancel_before_work(self):
        ev=Event(); ev.set(); events=[]
        with patch.object(w,'query_source') as query:
            w.run(['Example'],'Corporate',lambda e,v:events.append((e,v)),enabled={'Wikidata'},cancel=ev)
        query.assert_not_called()
        self.assertIn(('status',('Wikidata','Cancelled — incomplete',0)),events)
        self.assertEqual(events[-1],('done',None))
    def test_independent_providers_parallel(self):
        barrier=Barrier(2,timeout=2); events=[]
        def query(source,name):
            barrier.wait()
            return [w.lead(source,name,'https://example.com',name)]
        with patch.object(w,'query_source',side_effect=query):
            w.run(['Example'],'Corporate',lambda e,v:events.append((e,v)),enabled={'Wikidata','GLEIF'})
        self.assertIn(('status',('Wikidata','Completed — limited coverage',1)),events)
        self.assertIn(('status',('GLEIF','Completed — limited coverage',1)),events)
    def test_gdelt_serial(self):
        active=0; lock=Lock(); calls=[]
        def query(source,name):
            nonlocal active
            with lock:
                active+=1; self.assertEqual(active,1); calls.append(source); active-=1
            return []
        with patch.object(w,'query_source',side_effect=query),patch.object(w,'paced_wait',return_value=False):
            w.run(['Example'],'Corporate',lambda *_:None,enabled={'GDELT News','GDELT Adverse','GDELT Greek adverse'})
        self.assertEqual(calls,['GDELT News','GDELT Adverse','GDELT Greek adverse'])
