"""Synthetic Bridger cases and adversarial batch reviews. No customer data."""
import csv
import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from aml_intel import triage
from aml_intel.ingestion.providers import _bridger
from aml_intel.services import Services, Invalid
from aml_intel.workqueue import build
from helpers import make_pdf

PROFILE = dict(subject_type='individual',full_name='Elena Varga',dob='1987-08-26',nationalities=['Cyprus'])


def report(n=363):
    pages = []
    for start in range(0,n,5):
        lines = ['Bridger Insight XG',f'{n} Records'] if not start else []
        for i in range(start+1,min(start+6,n+1)):
            name = 'Elena Varga' if i<=28 else 'Elena Miriam Varga'
            lines += [f'{i}. {name} Score: 100 - WorldCompliance - Full',
                      'Entity Type: Individual', 'Reason Listed: '+('Enforcement:Terrorism' if 30<=i<=54 else 'PEP: Family Member'),
                      'Proprietary UID: '+str(820000+i),'Country: Canada','Entity Date: 08/26/1987','Occupation: Former official']
            if i==29:
                lines += ['AKA Elena Varga']
        pages.append(lines)
    return make_pdf(pages)


class GroupChecks(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.s=Services(Path(tmp.name))
        self.addCleanup(self.s.db.conn().close)
        self.cid=self.s.create_case(PROFILE)['id']

    def load(self,n=3):
        data=report(n)
        self.s.add_document(self.cid,'Fictional.pdf',data,ocr_enabled=False)
        return self.s.get_case(self.cid)

    def form(self,c,action='request',ids=None):
        return dict(snapshot=c['triage']['snapshot'],confirm=True,ids=ids or [k['id'] for k in c['candidates']],
                    action=action,source='Verified independent document, page 2',
                    rationale='Fictional test comparing civil register identifiers and original dates.')

    def complete(self,c,dates):
        sheet=list(csv.reader(io.StringIO(self.s.date_sheet(self.cid))))
        for i,d in enumerate(dates,1):
            sheet[i][2:4]=[d,'Training source p.'+str(i)]
        buf=io.StringIO()
        csv.writer(buf).writerows(sheet)
        data=dict(snapshot=c['triage']['snapshot'],csv=buf.getvalue())
        p=self.s.compare_dates(self.cid,data)
        self.assertEqual(len(p['rows']),len(dates))
        self.assertEqual(self.s.get_case(self.cid)['triage']['missing_dob'],c['triage']['missing_dob'])
        self.s.compare_dates(self.cid,dict(data,confirm=True,token=p['token']))
        return self.s.get_case(self.cid)

    def test_363(self):
        c=self.load(363)
        self.assertEqual(c['triage']['groups'],dict(full=29,partial=309,priority=25))
        flags=[k['resolution']['focus'] for k in c['candidates']]
        self.assertEqual(sum(f['priority'] for f in flags),25)
        self.assertTrue(all('Enforcement:Terrorism' in f['reason'] for f in flags if f['priority']))
        self.assertTrue(all('PEP: Family Member' in f['reason'] for f in flags if not f['priority']))
        from aml_intel.reports import builder
        shortlist=builder.build(self.s,self.cid,scope='shortlist')
        self.assertEqual(len(shortlist['candidates']),29)
        self.assertTrue(any('29 of 363' in x for x in shortlist['unresolved']))
        self.assertRaises(Invalid,builder.build,self.s,self.cid,scope='positive')
        self.assertEqual(c['triage']['matching_identifier'],0)
        self.assertEqual(c['triage']['missing_dob'],363)
        self.assertTrue(all(k['resolution']['queue']=='followup' for k in c['candidates']))
        self.assertRaises(Invalid,builder.build,self.s,self.cid,scope='significant')
        self.assertFalse(any(k['review']['complete'] for k in c['candidates']))
        self.assertTrue(any(item['link']=='match/'+str(self.cid) for item in build(self.s)['items']))
        ids=[k['id'] for k in c['candidates'] if k['triage']['code']=='partial']
        for action in ('verify_dob','Positive Match','reuse'):
            self.assertRaises(Invalid,self.s.review_group,self.cid,self.form(c,action,ids))
        result=self.s.review_group(self.cid,self.form(c,ids=ids))
        self.assertEqual(result,dict(count=309,awaiting=0,excluded=0))
        c=self.s.get_case(self.cid)
        self.assertEqual(sum(bool(k['decision']) for k in c['candidates']),309)
        self.assertEqual(c['triage']['groups']['full'],29)
        self.assertRaises(Invalid,self.s.set_case_meta,self.cid,'Closed')
        self.assertTrue(self.s.db.verify_audit()['ok'])

    def test_reference_join_and_gated_exclusion(self):
        self.s.add_supervisor('Fictional Reviewer','12345678')
        self.s.set_four_eyes(True,['False Positive'])
        c=self.complete(self.load(),['1987-08-26','1960-05-23'])
        yes,no,missing=c['candidates']
        self.assertEqual(yes['triage']['code'],'supported')
        self.assertEqual(yes['review']['label'],'Possible Match')
        self.assertEqual(no['triage']['action'],'verify_dob')
        self.assertRaises(Invalid,self.s.review_group,self.cid,self.form(c,'verify_dob'))
        self.assertFalse(any(k['decision'] for k in self.s.get_case(self.cid)['candidates']))
        data=self.form(c,'verify_dob',[no['id']])
        for bad in [dict(source=''),dict(confirm=False),dict(rationale=''),dict(ids=[no['id'],no['id']])]:
            self.assertRaises(Invalid,self.s.review_group,self.cid,{**data,**bad})
        r=self.s.review_group(self.cid,data)
        self.assertEqual((r['awaiting'],r['excluded']),(1,0))
        self.assertRaises(Invalid,self.s.review_group,self.cid,data)
        self.assertRaises(Invalid,self.s.set_case_meta,self.cid,'Closed')
        self.assertNotIn('Training source',str(self.s.audit_log(self.cid)))
        self.assertTrue(self.s.db.verify_audit()['ok'])

    def test_wrong_references_ambiguous_dates_and_stale_file(self):
        c=self.load()
        sheet=self.s.date_sheet(self.cid).replace(',,,',',1965-12-30,Fictional register p.1,')
        data=dict(snapshot=c['triage']['snapshot'],csv=sheet)
        preview=self.s.compare_dates(self.cid,data)
        for err in (sheet.replace('ref-820001','ref-820002'),sheet.replace('1965-12-30','02/04/1965'),
                    sheet.replace('1965-12-30','1965-00-26'),sheet.replace('1965-12-30','2090-10-10'),
                    sheet.replace('1965-12-30','1965'),sheet+sheet.splitlines()[1]):
            self.assertRaises(Invalid,self.s.compare_dates,self.cid,dict(data,csv=err))
        self.assertRaises(Invalid,self.s.compare_dates,self.cid,dict(data,confirm=True,token='wrong'))
        self.s.save_draft(self.cid,c['candidates'][0]['id'],dict(rationale='unfinished'))
        self.assertRaises(Invalid,self.s.compare_dates,self.cid,dict(data,confirm=True,token=preview['token']))
        self.assertRaises(Invalid,self.s.review_group,self.cid,self.form(c))
        self.assertEqual(self.s.get_case(self.cid)['triage']['missing_dob'],3)

    def test_genuine_exclusions_and_reuse(self):
        c=self.complete(self.load(2),['1960-05-23','1961-06-13'])
        self.assertEqual(self.s.review_group(self.cid,self.form(c,'verify_dob'))['excluded'],2)
        self.s.set_case_meta(self.cid,'Closed')
        self.cid=self.s.create_case(PROFILE,allow_duplicate=True)['id']
        c=self.complete(self.load(2),['1960-05-23','1961-06-13'])
        self.assertEqual([k['triage']['action'] for k in c['candidates']],['reuse','reuse'])
        r=self.s.review_group(self.cid,self.form(c,'reuse'))
        self.assertEqual(r['excluded'],2)
        self.assertTrue(self.s.db.verify_audit()['ok'])

    def test_batch_is_atomic(self):
        c=self.load()
        original=self.s.save_decision
        def fail_second(cid,kid,*args,**kw):
            if kid==c['candidates'][1]['id']:
                raise Invalid('Simulated failure')
            return original(cid,kid,*args,**kw)
        with patch.object(self.s,'save_decision',fail_second):
            self.assertRaises(Invalid,self.s.review_group,self.cid,self.form(c))
        self.assertFalse(any(k['decision'] for k in self.s.get_case(self.cid)['candidates']))

    def test_recover_existing_alias_without_overwriting_correction(self):
        k=self.load(30)['candidates'][28]
        del k['attributes']['aliases']
        self.assertEqual(triage.assess(PROFILE,k)['code'],'full')
        k['history']=[dict(key='aliases',op='removed')]
        self.assertNotEqual(triage.assess(PROFILE,k)['code'],'full')

    def test_no_table_or_comment_leak(self):
        a,b=_bridger([dict(page=1,text='Bridger Insight XG\n1. Elena Varga Score: 95 - Test\nComments Source: Demo || Category: Category A\nCountry: Spain\n2. Elena Other Varga Score: 96 - Test\nCountry: France',
                 tables=[dict(headers=['Input Information'],rows=[dict(label='Name',left='Elena Varga',right='Elena Varga'),
                             dict(label='DOB',left='1987-08-26',right='1963-08-26')])])])['candidates']
        self.assertIn('dob',a['attributes'])
        self.assertNotIn('dob',b['attributes'])
        self.assertNotIn('risk_category',b['attributes'])
        self.assertEqual(a['attributes']['residence'][0]['value'],'Spain')
        self.assertEqual(b['attributes']['residence'][0]['value'],'France')

