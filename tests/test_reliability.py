"""Offline release checks. Run with the standard library or pytest."""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import random
import sys
import tempfile
import time
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))

from aml_intel import bulk, casesummary, fatf, workqueue
from aml_intel.ai import assistant, orchestrator
from aml_intel.disclosure import Disclosures
from aml_intel.identity import names
from aml_intel.screening import sanctions as lists
from aml_intel.screening.lists.ofac import Entry
from aml_intel.services import Services, Invalid
from aml_intel.storage.db import CURRENT_ACTOR


def entry(i, name, kind='Individual', aliases=()):
    return Entry(str(i), name, kind, aliases, (), '')


def xml(name='Liwei'):
    return (f'<sdnList><sdnEntry><uid>1</uid><lastName>{name}</lastName>'
            '<sdnType>Individual</sdnType></sdnEntry></sdnList>').encode()


class Reliability(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.path = Path(temp.name)
        self.addCleanup(temp.cleanup)
        self.s = Services(self.path)
        self.addCleanup(self.s.db.conn().close)
        self.lists = patch.dict(lists.LISTS, {'OFAC': dict(lists.LISTS['OFAC'], minimum=1)}, clear=True)
        self.lists.start()
        self.addCleanup(self.lists.stop)
        self.download = patch.object(lists, '_download', side_effect=OSError('offline test'))
        self.download.start()
        self.addCleanup(self.download.stop)
        self.addCleanup(lists._cache.clear)

    def store(self, name='Liwei'):
        return lists.store(self.path, 'OFAC', xml(name), 'fixture', 'synthetic')

    def test_spacing_and_fuzzy(self):
        for a,b in [('Li Wei','Liwei'), ('Al Noor','Alnoor'), ('Katherine Petrov','Katharine Betrov')]:
            self.store(b)
            r = lists.screen(self.path, dict(full_name=a), offline=True)
            self.assertTrue(r['complete'])
            self.assertEqual(r['results'][0]['name_similarity'], names.compare_pair(a,b)['score'])

    def test_index_vs_exhaustive(self):
        rng = random.Random(12)
        words = ['Li', 'Wei', 'Liwei', 'Juan', 'John', 'Al', 'de', 'bin', 'L', 'Z', 'George', 'Georgios',
                 'Smith', 'Smyth', 'Liang', 'aaab', 'aba', 'bbba', 'Limited', 'Ltd', 'House', 'Theta', 'A' * 52]
        def phrase():
            return ' '.join(rng.choices(words, k=rng.randint(1, 3)))
        entries = [entry(i, phrase(), rng.choice(['Entity', 'Individual']), (phrase(),)) for i in range(80)]
        idx = lists.NameIndex(entries)
        for threshold in (.6, .8, .85, .91, .99):
            for corp in (True, False):
                for _ in range(6):
                    q = [phrase(),phrase()]
                    got = set(idx.candidates(q, corp, threshold))
                    for i,e in enumerate(entries):
                        if i in got:
                            continue
                        for a in q:
                            for b in (e.name, *e.aliases):
                                r = names.compare_pair(a, b, corp or e.kind == 'Entity')
                                self.assertLess(r['score'], threshold, (a,b,threshold,r))

    def test_higher_scoring_alias_reaches_screening(self):
        candidate = entry(1,'Li Wei Xi',aliases=('Liwei',))
        res = lists.screen(None,dict(full_name='Li Wei'),['DEMO'],threshold=.95,simulated_list=[candidate])
        self.assertEqual(res['results'][0]['matched_name'],'Liwei')

    def test_recovered_source_without_any_successful_baseline(self):
        cid = self.s.create_case(dict(full_name='Li Wei'))['id']
        self.assertEqual(bulk.rescreen(self.s,[cid],offline=True)['alerts'],[])
        self.store()
        self.assertEqual(bulk.rescreen(self.s,[cid],offline=True)['alerts'][0]['new'],[dict(source='OFAC',uid='1')])
        self.assertFalse(bulk.rescreen(self.s,[cid],offline=True)['alerts'])

    def test_bulk_different_reference_and_alias(self):
        self.store()
        data = (b'name,type,dob,reference,aliases\nSam Example,Individual,1978,A,\n'
                b'Sam Example,Individual,1978,B,\nSam Example,Individual,1978,B,Liwei\n'
                b'Sam Example,Individual,1978,B,Liwei\n')
        rows, errors = bulk.read_rows('test.csv', data)
        self.assertFalse(errors)
        self.assertEqual([x['duplicate_of'] for x in rows], [None,None,None,4])
        results = bulk.run_bulk(self.path, rows, .85, offline=True)
        self.assertEqual([len(x['hits']) for x in results], [0,0,1,1])
        self.assertEqual(results[-1]['reference'], 'B')

    def test_outage_and_return(self):
        self.store('Other Fixture')
        cid = self.s.create_case(dict(full_name='Li Wei'))['id']
        def run():
            return bulk.rescreen(self.s, [cid], offline=True)['alerts']
        self.assertEqual(run(), [])
        first = self.s.list_runs(cid)[0]['id']
        for name in ['OFAC.json','OFAC.xml']:
            (self.path/'lists'/name).unlink()
        self.assertEqual(run(), [])
        self.assertEqual(run(), [])
        self.store()
        change = run()[0]
        self.assertEqual(change['baseline_runs'], {'OFAC': first})
        self.assertEqual(change['new'], [dict(source='OFAC', uid='1')])
        self.assertEqual(run(), [])
        (self.path/'lists'/'OFAC.json').unlink()
        self.assertEqual(run(), [])
        self.store('Other Fixture')
        self.assertEqual(run()[0]['removed'], [dict(source='OFAC', uid='1')])

    def test_stale_and_failed_refresh(self):
        meta = self.store()
        profile = dict(full_name='Li Wei')
        self.assertFalse(lists.screen(self.path, profile, refresh=True)['complete'])
        meta['retrieved_epoch'] = time.time() - 30*86400
        (self.path/'lists'/'OFAC.json').write_text(json.dumps(meta))
        for offline in [True,False]:
            r = lists.screen(self.path,profile,offline=offline)
            self.assertFalse(r['complete'])
            self.assertTrue(r['results'])
            self.assertTrue(r['sources']['OFAC']['stale'])
        rows, _ = bulk.read_rows('input.csv',b'name,reference\nLi Wei,A\nLi Wei,B\n')
        res = bulk.run_bulk(self.path, rows, .85)
        self.assertTrue(all(x['status']=='Incomplete coverage' for x in res))
        self.assertIn(b'OFAC',bulk.export(res,'csv')[0])

    def test_clearance_tracks_company_and_customer(self):
        company = dict(full_name='Sample Testing Ltd',subject_type='corporate',registration_number='ABC777',customer_ref='D2')
        def hit(p,no):
            cid = self.s.create_case(p,allow_duplicate=True)['id']
            return cid,self.s.add_manual_candidate(cid,p['full_name'],dict(registration_number=no,reference_id='P111'))
        c,k = hit(company,'ABC888')
        self.s.save_decision(c,k['id'],'False Positive','Different registration numbers on the two original documents.')
        for p,no in [(company,'ABC777'),(dict(company, registration_number='ABC111'),'ABC888')]:
            c2,k2 = hit(p,no)
            self.assertEqual(k2['prior_clearance']['status'],'changed')
            with self.assertRaises(Invalid):
                self.s.reuse_clearance(c2,k2['id'],k2['prior_clearance']['id'])
            self.assertFalse(self.s.reuse_all_clearances(c2)['reused'])
        c3,k3 = hit(company,'ABC888')
        self.assertEqual(self.s.reuse_all_clearances(c3)['reused'],[k3['id']])

    def test_incomplete_fatf_preserves_previous(self):
        links = {k:dict(url='fixture',published=fatf.STARTING_POINT['published']) for k in ('grey','black')}
        m = fatf.FatfMonitor(self.s.db)
        g = dict(listed=list(fatf.STARTING_POINT['grey']),removed=[])
        b = dict(listed=dict(fatf.STARTING_POINT['black']))
        m._apply(links,g,b,'2026-12-14')
        before = m._statuses()
        for badg,badb in [(dict(listed=['AO'],removed=[]),b),(g,dict(listed={'IR':'countermeasures'}))]:
            with self.assertRaises(fatf.FatfError):
                m._apply(links,badg,badb,'2026-12-14')
            self.assertEqual(m._statuses(),before)
        self.assertFalse(m.changes())

    def test_truncated_fatf_page_reports_failure(self):
        base = 'https://www.fatf-gafi.org/en/publications/High-risk-and-other-monitored-jurisdictions/'
        grey = base+'increased-monitoring-october-2026.html'
        black = base+'call-for-action-october-2026.html'
        date = '<p>Paris, 30 October 2026</p>'
        pages = {fatf.TOPIC_URL:f'<a href="{grey}">Grey</a><a href="{black}">Black</a>',
                 grey:date+'<h3>Angola</h3>',
                 black:date+'<h2>Jurisdictions subject to a call for countermeasures</h2>'
                       '<h3>Iran</h3><h3>Democratic People\'s Republic of Korea (DPRK)</h3>'
                       '<h2>Jurisdictions subject to a call for enhanced due diligence</h2><h3>Myanmar</h3>'}
        m = fatf.FatfMonitor(self.s.db,fetcher=lambda url,*a,**kw:(pages[url],url))
        st = fatf.STARTING_POINT
        links = {k:dict(url='fixture',published=st['published']) for k in ('grey','black')}
        m._apply(links,dict(listed=st['grey'],removed=[]),dict(listed=st['black']),'2026-12-14')
        before = m._statuses()
        result = m.check()
        self.assertEqual(result['status'],'failed')
        self.assertIn('17 previously listed',result['errors'][0])
        self.assertEqual(m._statuses(),before)
        self.assertFalse(m.changes())

    def test_web_drafts_and_updates(self):
        c = self.s.create_case(dict(full_name='Fictional Customer'))['id']
        k = self.s.add_manual_candidate(c,'Another Example')['id']
        self.s.set_case_work(c, assignee=None)
        tok = CURRENT_ACTOR.set('anna')
        self.addCleanup(CURRENT_ACTOR.reset,tok)
        self.s.set_case_work(c,assignee='anna',expected_assignee=None)
        self.s.save_draft(c,k,dict(rationale='private draft'))
        CURRENT_ACTOR.set('ben')
        with self.assertRaises(Invalid):
            self.s.set_case_work(c,assignee='ben',expected_assignee=None)
        self.assertIsNone(self.s.get_candidate(c,k)['draft'])
        self.s.save_decision(c,k,'Possible Match','Another identifier is needed to review this hit.',expected_decision_id=None)
        CURRENT_ACTOR.set('anna')
        with self.assertRaises(Invalid):
            self.s.save_decision(c,k,'False Positive','These identifiers conflict on the source report.',expected_decision_id=None)
        self.assertEqual(self.s.get_candidate(c,k)['draft']['rationale'],'private draft')
        # A possible match remains open until the analyst resolves it.
        item = workqueue.build(self.s)['items'][0]
        self.assertEqual(item['kind'], 'followup')
        self.assertEqual(item['link'], f'match/{c}?c={k}')
        with self.assertRaises(Invalid):
            self.s.set_case_meta(c, 'Closed')

    def test_time_comparison_and_reopened_case(self):
        c = self.s.create_case(dict(full_name='Example Customer'))['id']
        k = self.s.add_manual_candidate(c,'Example Candidate')['id']
        with self.s.db.tx() as conn:
            conn.execute('UPDATE cases SET created_at=?', ((datetime.now(timezone.utc)-timedelta(minutes=20)).isoformat(),))
        self.s.save_decision(c,k,'Possible Match','A second source is needed for review.')
        self.assertEqual(casesummary.time_metrics(self.s,baseline=30)['last_30_days']['minutes_saved_per_case'],10)
        self.s.save_decision(c,k,'Pending Review','')
        self.assertEqual(casesummary.time_metrics(self.s,baseline=30)['last_30_days']['cases'],0)

    def test_assistant_privacy_and_usage(self):
        db = self.s.db
        q = 'How do aliases work?'
        with self.assertRaises(orchestrator.AIDisabled):
            assistant.answer(db,q)
        db.set_secret('openai','fictional-test-key')
        db.set_setting('ai',dict(enabled=True,authorised=True))
        self.s.create_case(dict(full_name='Invisible Customer'))
        def fake(method,path,key,body,timeout):
            self.assertEqual(path,'/responses')
            self.assertFalse(body['store'])
            self.assertEqual(body['input'],q)
            self.assertNotIn('Invisible Customer',str(body))
            return dict(status='completed',usage=dict(input_tokens=42,output_tokens=11),
                        output=[dict(type='message',content=[dict(type='output_text',text='Verify the source.')])])
        d = Disclosures()
        preview = d.preview('assistant',self.s,None,dict(question=q),{})
        d.consume(preview['id'],'assistant',None,dict(question=q),db)
        with self.assertRaises(Invalid):
            d.consume(preview['id'],'assistant',None,dict(question=q),db)
        self.assertEqual(assistant.answer(db,q,fake)['answer'],'Verify the source.')
        self.assertEqual(orchestrator.usage(db)['requests'],1)
        self.assertNotIn(q,str(self.s.audit_log()))
        with self.assertRaises(orchestrator.AIRejected):
            assistant.answer(db,'My email is example@example.com',fake)
        db.set_setting('app',dict(offline_mode=True))
        with self.assertRaises(orchestrator.AIDisabled):
            assistant.answer(db,q,fake)


if __name__ == '__main__':
    unittest.main()
