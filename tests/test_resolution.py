"""Synthetic identity and exclusion tests. No network or shared customer data."""
import tempfile, time, unittest, threading, io
from pathlib import Path
from unittest.mock import patch, Mock
from helpers import make_pdf
from aml_intel import resolution
from aml_intel.services import Services, Invalid
from aml_intel.storage.db import now
from aml_intel.screening import sanctions
from aml_intel.identity import vault
from aml_intel.research import proactive

SCHEME = "XX-CIVIL"
PROFILE = dict(full_name="Elena Varga", subject_type="individual", dob="1987-08-26",
               id_numbers=[dict(type="National ID",number="AB19872221")],father_name="Daniel Varga")
DOB = "Date of birth: 1961-03-19"
ID = "National ID: FG92348710"
RULE_OUT = [DOB, ID, "Father name: Sameer Khan"]
VETO = {
    "name_only": [], "missing_id": [DOB], "missing_date": [ID], "year_only": [ID, "Date of birth: 1961"],
    "same_date": [ID,"Date of birth: 1987-08-26"], "near_date": [ID,"Date of birth: 1986-08-26"],
    "same_id": [DOB,"National ID: AB19872221"], "typo": [DOB,"National ID: AB19872222"],
    "passport": [DOB,"Passport: FG92348710"], "relative": RULE_OUT+["Category: PEP family member"],
    "sanctions": RULE_OUT+["Category: Sanctions"], "pep": RULE_OUT+["Role: Prime Minister","Category: PEP"],
    "age_only": ["Incident date: 1991","Role at event: Director"], "parent_only": ["Father name: Sameer Khan"]
}

def report(rows):
    pages=[]
    for i, details in enumerate(rows,1):
        if (i-1)%5==0:
            pages.append(([f"{len(rows)} matches found"] if i==1 else [])+[f"Page {len(pages)+1} of {(len(rows)+4)//5}"])
        pages[-1].extend([f"Match {i}: Elena Varga", "Entity type: Individual",f"Reference ID: R-{1000+i}"])
        pages[-1].extend(details)
    return make_pdf(pages)

class ResolutionTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.s=Services(Path(tmp.name))
        self.addCleanup(self.s.db.conn().close)
        self.cid=self.s.create_case(PROFILE,risk_level="Low")["id"]
    def add(self,rows=None):
        self.s.add_document(self.cid,'Official.pdf',report(rows or [RULE_OUT,RULE_OUT]),ocr_enabled=False)
        return self.case()['documents'][0]
    def case(self):
        return self.s.get_case(self.cid)
    def screen(self, elapsed=0, complete=True, results=None):
        states={k:dict(status="Completed",list=dict(retrieved_epoch=time.time()-elapsed)) for k in sanctions.LISTS}
        if not complete:
            next(iter(states.values()))["status"]="Failed"
        self.s.save_run(self.cid,"sanctions","Complete" if complete else "Failed",
             dict(complete=complete, results=results or [], threshold=.85,
                  profile_key=self.case()['resolution']['profile_key'], sources=states),now())
    def approve(self,doc=None):
        data=dict(profile_key=self.case()['resolution']['profile_key'],scheme=SCHEME,
                 source="Fictional KYC register p.1", confirmed=True)
        if doc is not None:
            data.update(document=doc["id"],sha256=doc["sha256"],source="Fictional official registry p.1")
        return resolution.attest(self.s,self.cid,data)
    def enable(self,**opts):
        p=dict(enabled=True,scheme=SCHEME,authorised=True,require_search=False)
        p.update(opts)
        return resolution.configure(self.s,p)
    def test_auto(self):
        doc=self.add()
        self.assertFalse(resolution.policy(self.s.db)['enabled'])
        self.enable()
        self.screen()
        self.assertEqual(self.approve()['automatic'],0)
        run=self.approve(doc)
        k=self.case()['candidates'][0]
        self.assertEqual(run['automatic'],2,(run,k['resolution'],k['triage']))
        self.assertEqual(k['decision']['decision'],'False Positive')
        self.assertEqual(resolution.run(self.s,self.cid,'again')['automatic'],0)
        h=resolution.history(self.s,self.cid,k['id'])
        self.assertTrue(any(x['data'].get('record',{}).get('automatic') for x in h))
        self.screen(complete=False)
        self.assertEqual(self.case()['candidates'][0]['decision']['decision'],'Pending Review')
        self.screen()
        self.assertEqual(resolution.run(self.s,self.cid,'again')['automatic'],0)
    def test_veto(self):
        doc=self.add(list(VETO.values()))
        self.enable()
        self.screen()
        self.approve()
        self.assertEqual(self.approve(doc)['automatic'],0)
        records=self.case()['candidates']
        self.assertEqual(len(records),len(VETO))
        for title,k in zip(VETO, records):
            self.assertIsNone(k['decision'],title)
    def test_freshness(self):
        doc=self.add()
        self.enable()
        self.screen(10**7)
        self.approve()
        self.assertEqual(self.approve(doc)['automatic'],0)
        self.screen(results=[dict(name='Test record')])
        self.assertEqual(resolution.run(self.s,self.cid,'hit')['automatic'],0)
        self.screen()
        self.assertEqual(resolution.run(self.s,self.cid,'ready')['automatic'],2)
        self.enable(enabled=False)
        self.assertEqual(self.case()['candidates'][0]['decision']['decision'],'Pending Review')
    def test_sensitive_data(self):
        plan=proactive.plan(dict(PROFILE, aliases=['Elena Varga AB19872221','Helena Varga'],residence_country='Cyprus',
            occupation='Passport AB19872221'),{'research_sources':['GDELT News']})
        self.assertTrue(plan)
        for word in ('AB19872221','Daniel','1987','Passport'):
            self.assertNotIn(word,str(plan))
    def test_auto_stale_at_closure(self):
        doc=self.add()
        self.enable()
        self.screen()
        self.approve()
        self.assertEqual(self.approve(doc)['automatic'],2)
        self.screen(10**7)
        with self.assertRaises(Invalid):
            self.s.set_case_meta(self.cid,status='Closed')
        self.assertEqual(resolution.run(self.s,self.cid,'stale')['reopened'],2)
    def test_web_stale(self):
        doc=self.add()
        self.enable(require_search=True)
        self.screen()
        self.approve()
        self.assertEqual(self.approve(doc)['automatic'],0)
        p=self.s._profile(self.cid)
        sources=['GDELT News']
        self.s.db.set_setting('app',dict(research_sources=sources))
        queries=proactive.plan(p,dict(research_sources=sources))
        job=Mock(cancel=threading.Event())
        with patch.object(proactive.engine,'run',return_value=dict(statuses={sources[0]:dict(status='Completed — limited coverage',results=0)},leads=[])):
            proactive.execute(self.s,self.cid,p,queries,{},job)
        self.assertTrue(self.case()['resolution']['search']['complete'])
        self.assertEqual(sum(bool((k['decision'] or {}).get('automatic')) for k in self.case()['candidates']),2)
        with self.s.db.tx() as c:
            resolution.event(self.s,c,self.cid,'public_started',dict(queries=queries,profile_key=resolution.fingerprint(p)))
        with self.assertRaises(Invalid):
            self.s.set_case_meta(self.cid,status='Closed')
        self.assertEqual(resolution.run(self.s,self.cid,'incomplete')['reopened'],2)
    def test_identity_data(self):
        pdf=make_pdf([['Full name: Elena Varga','Mother name: Fictional Elena','Nationality: Cyprus']])
        item=vault.add(self.s,self.cid,pdf,'Passport','eng')
        self.assertFalse(self.s._profile(self.cid).get('mother_name'))
        self.assertEqual(vault.file(self.s,self.cid,item['id'])[0],pdf)
        raw=self.s.db.one('SELECT meta,body FROM identity_assets WHERE id=?',(item['id'],))
        self.assertNotIn(b'Elena',raw['meta'])
        self.assertNotIn(b'%PDF',raw['body'])
        changes=dict(assets=[item['id']],values={'mother_name':'Fictional Elena'},confirm=True,
                     profile_key=self.case()['resolution']['profile_key'])
        vault.apply(self.s,self.cid,changes)
        self.assertEqual(self.s._profile(self.cid)['mother_name'],'Fictional Elena')
        with self.assertRaises(Invalid):
            vault.apply(self.s,self.cid,changes)
    def test_photo(self):
        from PIL import Image,ImageDraw
        image=Image.new('RGB',(480,480),'white')
        ImageDraw.Draw(image).ellipse((64,64,396,396),fill='red')
        buf=io.BytesIO()
        image.save(buf,format='PNG')
        self.add()
        kid=self.case()['candidates'][0]['id']
        vault.add(self.s,self.cid,buf.getvalue(),'Customer photo','eng')
        with self.assertRaises(Invalid):
            vault.add(self.s,self.cid,buf.getvalue(),'Source photo','eng','file:///c:/example',kid)
        vault.add(self.s,self.cid,buf.getvalue(),'Source photo','eng','https://example.org/photo',kid)
        self.assertTrue(vault.show(self.s,self.cid)[0]['near_copy'])
        self.assertIsNone(self.case()['candidates'][0]['decision'])
    def test_incident_and_family(self):
        self.s.update_profile(self.cid,dict(PROFILE,dob='2002-08-26'))
        self.add([['Incident date: 2010','Role at event: Minister','Father name: Sameer Khan'],RULE_OUT])
        x=self.case()['candidates'][0]['resolution']
        self.assertEqual(x['timeline'][0]['age'],'7–8')
        self.assertTrue(x['age_concern'])
        self.assertTrue(x['family'])

    def test_longer_name_requires_independent_evidence(self):
        self.s.update_profile(self.cid,dict(PROFILE,full_name='Mohammed Khan',dob='2002-08-26'))
        rows=[[], RULE_OUT, RULE_OUT+['Category: PEP'], ['Aliases: Mohammed Khan'],
              ['Offense date: 2010'], ['Offence: Fraud in 2010'], ['Incident date: 1998'],
              ['Notes: Son of a minister elected in 2010'], ['Source date: 2010'],
              ['Date of birth: 2002-08-26'], ['Notes: Father arrested in 2010'],
              ['Notes: Published in 2010'], ['Occupation: Member of Parliament in 2010'],
              ['Notes: Committed fraud in 2010'], ['Offense date: 2010']+RULE_OUT]
        pages=[]
        for i,row in enumerate(rows):
            if not i%5:
                pages.append([f'{len(rows)} matches found'] if not i else [])
            pages[-1].extend([f'Match {i+1}: Muhammad Ali Khan','Entity type: Individual',
                              f'Reference ID: R-{1001+i}',*row])
        self.s.add_document(self.cid,'Fictional.pdf',make_pdf(pages),ocr_enabled=False)
        doc=self.case()['documents'][0]
        self.enable()
        self.screen()
        self.approve()
        self.assertEqual(self.approve(doc)['automatic'],1)
        records=sorted(self.case()['candidates'],key=lambda x:x['seq'])
        self.assertEqual([k['seq'] for k in records if k['decision']],[2])
        self.assertEqual(records[1]['decision']['decision'],'False Positive')
        focus=[k['resolution']['focus'] for k in records]
        self.assertEqual(focus[0]['bucket'],'differences')
        self.assertEqual(focus[0]['extra_name']['words'],['ali'])
        self.assertEqual(focus[3]['bucket'],'review')
        self.assertTrue(focus[3]['extra_name']['alias'])
        self.assertEqual(focus[9]['bucket'],'review')
        for i in [4,5,12,13,14]:
            self.assertTrue(focus[i]['chronology'],i)
            self.assertIn('2010',focus[i]['reason'])
            self.assertIn('7',focus[i]['reason'])
        self.assertIn('Before birth',focus[6]['reason'])
        for i in [7,8,10,11]:
            self.assertFalse(focus[i]['chronology'],i)
        from aml_intel.identity.context import extra_name
        for name in ['Muhammad bin Khan','Khan Mohammed','Mohammed Ali','Mr Muhammad Khan']:
            self.assertIsNone(extra_name(dict(full_name='Mohammed Khan'),dict(name=name,triage={})))
    def test_exports(self):
        from aml_intel.reports import builder
        self.add([['Date of birth: 1987-08-26','Father name: Daniel Varga'],RULE_OUT,[]])
        m=builder.build(self.s,self.cid,scope='significant')
        self.assertEqual([x['seq'] for x in m['candidates']],[1])
        self.assertIn('Agreement',m['candidates'][0]['narrative'][0])
        self.assertIn('Limited export',str(m['unresolved']))

    def test_supervisor_gate(self):
        self.s.add_supervisor('Fictional Supervisor','Test-153729')
        self.s.set_four_eyes(True,['False Positive'],risk_based=False)
        doc=self.add()
        self.enable()
        self.screen()
        self.approve()
        r=self.approve(doc)
        self.assertEqual((r['automatic'],r['awaiting']),(0,2))
        self.assertFalse(any(k['review']['complete'] for k in self.case()['candidates']))
        with self.assertRaises(Invalid):
            self.s.set_case_meta(self.cid,status='Closed')

    def test_parent_and_name_variants(self):
        self.s.update_profile(self.cid,dict(PROFILE,father_name='Muhammad Irfan'))
        self.add([[DOB,ID,'Father name: Mohammad Irfan'],[DOB,ID,'Father name: Mohammed Ahmad']])
        rows=self.case()['candidates']
        self.assertNotEqual(rows[0]['resolution']['comparisons'][0]['status'],'contradictory')
        self.assertNotEqual(rows[1]['resolution']['comparisons'][0]['status'],'exact')
        self.assertFalse(any(k['decision'] for k in rows))

    def test_optional_parent_rule(self):
        doc=self.add([[DOB,ID],RULE_OUT])
        self.enable(min_conflicts=3)
        self.screen()
        self.approve()
        self.assertEqual(self.approve(doc)['automatic'],1)
        self.assertIsNone(self.case()['candidates'][0]['decision'])

    def test_retention_closed_only(self):
        self.enable(retention_days=1)
        pdf=make_pdf([['Full name: Elena Varga','Mother name: Fictional Elena','Nationality: Cyprus']])
        asset=vault.add(self.s,self.cid,pdf,'Passport','eng')
        with self.s.db.tx() as c:
            c.execute("UPDATE identity_assets SET created_at='2020-01-01' WHERE id=?",(asset['id'],))
        self.assertEqual(vault.purge(self.s,True)['count'],0)
        with self.s.db.tx() as c:
            c.execute("UPDATE cases SET status='Closed',updated_at='2020-01-02' WHERE id=?",(self.cid,))
        self.assertEqual(vault.purge(self.s)['count'],1)
        self.assertEqual(vault.file(self.s,self.cid,asset['id'])[0],pdf)
        self.assertEqual(vault.purge(self.s,True)['count'],1)
        with self.assertRaises(Invalid):
            vault.file(self.s,self.cid,asset['id'])

    def test_public_lead_before_import(self):
        p=self.s._profile(self.cid)
        sources=['GDELT News']
        self.s.db.set_setting('app',dict(research_sources=sources))
        queries=proactive.plan(p,dict(research_sources=sources))
        lead=dict(source=sources[0],title='Elena Varga in Cyprus',detail='Working in Limassol',query='Elena Varga',url='https://example.org/news')
        job=Mock(cancel=threading.Event())
        with patch.object(proactive.engine,'run',return_value=dict(statuses={sources[0]:dict(status='Completed — limited coverage',results=1)},leads=[lead])):
            result=proactive.execute(self.s,self.cid,p,queries,{},job)
        self.assertEqual(result['leads'],1)
        self.add([['Nationality: Cyprus'],RULE_OUT])
        search=self.case()['resolution']['search']
        self.assertEqual(search['items'][0]['links'][0]['seq'],1)
        self.assertEqual(search['items'][0]['url'],lead['url'])

    def test_no_sensitive_alias_to_search(self):
        case=self.case()
        k=dict(name='Elena Varga',attributes={'aliases':[{'value':'Passport ZZ71446280'},{'value':'Elsa Varga'}]})
        names=proactive.candidate_terms(case,k)
        self.assertNotIn('ZZ71446280',str(names))
        self.assertIn('Elsa Varga',names)
        with self.assertRaises(Invalid):
            proactive.candidate_terms(case,dict(k,name='Elena AB19872221'))

    def test_surname_first_search_keeps_identifier_guards(self):
        case = self.case()
        k = dict(name='Varga, Elena', attributes={'aliases': [
            {'value': 'Varga, Elsa'}, {'value': 'Varga, Passport ZZ71446280'}]})
        names = proactive.candidate_terms(case, k)
        self.assertEqual(names[0], 'Elena Varga')
        self.assertIn('Elsa Varga', names)
        self.assertNotIn('ZZ71446280', str(names))
        st = dict(research_sources=['Wikidata'])
        self.assertEqual(proactive.plan(dict(PROFILE, full_name=k['name']), st)['Wikidata'][0], names[0])
        for unsafe in ('Varga, AB19872221', 'Passport, Elena', 'Varga, Elena, unrelated', 'Varga,'):
            with self.subTest(unsafe=unsafe):
                with self.assertRaises(Invalid):
                    proactive.candidate_terms(case, dict(k, name=unsafe))
                self.assertEqual(proactive.plan(dict(PROFILE, full_name=unsafe), st), {})

    def test_local_ai_suggestions_require_text(self):
        import json
        from aml_intel.identity.document_read import local_fields
        with patch('aml_intel.identity.document_read.http.client.HTTPConnection') as conn:
            resp=conn.return_value.getresponse.return_value
            resp.status=200
            resp.read.return_value=json.dumps(dict(response=json.dumps(dict(full_name='Elena Varga',number='INVENTED',extra='Example')))).encode()
            self.assertEqual(local_fields('Full name Elena Varga','test-model'),dict(full_name='Elena Varga'))
            conn.assert_called_once_with('127.0.0.1',11434,timeout=40)

    def test_assisted_coverage(self):
        from aml_intel.ai.orchestrator import review_score
        self.add()
        k=self.case()['candidates'][0]
        refs={'C1':('customer','full_name'),'E1':('pdf','name',1),'C2':('customer','dob'),'E2':('pdf','dob',1)}
        report=dict(points=[dict(citations=['C1','E1'],kind='fact'),dict(citations=['C2','E2'],kind='inference')],contradictions=[])
        score=review_score(k,report,refs)
        self.assertEqual(score['total'],2)
        self.assertEqual(score['uncovered'],['Date of birth'])
        self.assertEqual(score['agreement'],k['resolution']['grade'])
        self.assertIsNone(k['decision'])

    def test_assisted_review_prevents_auto(self):
        doc=self.add()
        self.enable()
        self.screen()
        self.approve()
        kid=self.case()['candidates'][0]['id']
        with self.s.db.tx() as c:
            resolution.event(self.s,c,self.cid,'ai_review',dict(review={}),kid)
        self.assertEqual(self.approve(doc)['automatic'],1)
        self.assertIsNone(self.case()['candidates'][0]['decision'])
