"""Fictional PDF cases and a stub search provider. No external traffic."""
from unittest.mock import patch
import pytest
from fastapi.testclient import TestClient
from aml_intel.api.app import create_app
from aml_intel.research import report, open_web
from aml_intel import resolution
from test_resolution import report as make_report, PROFILE
from test_api import wait, H


@pytest.fixture
def case(tmp_path):
    app = create_app(tmp_path, token='TOKEN', allowed_hosts={'testserver'}, start_scheduler=False, fetch_logo=False)
    s = app.state.svc
    cid = s.create_case(dict(PROFILE,dob='2002-08-26',father_name='Mohammed Ali',mother_name='Nora Varga'))['id']
    s.db.set_setting('app',dict(offline_mode=False,research_sources=[report.PROVIDER]))
    s.db.set_secret(report.PROVIDER, 'test-only-fake-key')
    with TestClient(app,headers=H) as client:
        yield client,s,cid


def test_family_and_dates(case):
    client,s,cid=case
    s.add_document(cid,'Example.pdf',make_report([
        ['Father name: Mohammed Al Zar'],
        ['Relationship: Son of Mohammed Al Zar'],
        ['Father name: Muhammad Ali'],
        ['Mother name: Nora Varga'],
        ['Occupation: Member of Parliament in 2010'],
        ['Occupation: Son of a member of parliament in 2010'],
        ['Date of birth: 2002-08-26','Father name: Mohammed Al Zar'],
        ['Occupation: Member of Parliament in 1999'],
        ['Mother name: Mila Ivanova'],
        ['Occupation: Member of Parliament (2010-2015)'],
        ['Occupation: Member of Parliament 2010'],
        ['Relationship: Elena Varga, daughter of Mohammed Al Zar'],
        ['Relationship: Someone Else, daughter of Mohammed Al Zar'],
    ]),ocr_enabled=False)
    rows=client.get(f'/api/cases/{cid}').json()['candidates']
    x=[k['resolution'] for k in rows]
    assert x[0]['focus']['parent'] and x[0]['focus']['bucket']=='differences'
    assert x[1]['focus']['parent'] and x[1]['context']['parent_unspecified'][0]['page']==1
    assert not x[2]['focus']['parent'] and not x[3]['focus']['parent']
    assert x[2]['focus']['bucket']=='review' and 'spelling variant' in x[2]['explanation']
    assert x[4]['timeline'][0]['age']=='7–8' and x[4]['focus']['chronology']
    assert x[4]['focus']['page']==1 and x[4]['focus']['bucket']=='sensitive'
    assert not x[5]['focus']['chronology']
    assert x[6]['focus']['bucket']=='review' and x[6]['strong']
    assert x[7]['focus']['chronology'] and 'predates' in x[7]['focus']['reason']
    assert x[8]['focus']['parent'] and x[8]['focus']['page']==2
    assert all(r['focus']['chronology'] for r in x[9:11])
    assert x[11]['focus']['parent'] and not x[12]['focus']['parent']
    assert not any(k['decision'] for k in rows)


def test_country_focus_is_a_view_and_preserves_every_hit(case):
    client,s,cid=case
    s.update_profile(cid,dict(PROFILE,nationalities=['Cyprus','Pakistan'],residence_country='ZA'))
    rows=[['Nationality: Greek','Category: Fraud'],
          ['Country: South Africa','Category: Fraud'],['Nationality: GBR; CYP'],
          ['Country: Canada','Category: Sanctions'],['Country: Canada','Reason listed: Terrorism'],
          ['Risk: Fraud'],['Country: Unknown'],['Country: Canada','Category: PEP family member'],
          ['Country: CAN','Date of birth: 1987-08-26'],['Country: Canada','Notes: Listed by OFAC'],
          ['Country: Kenya','Incident country: Pakistan'],['Nationality: Canada; Unverified'],
          ['Country: France','Category: Adverse Media: Fraud'],['Occupation: Terrorist financing'],
          ['Country: United Kingdom','Risk: Fraud','Notes: Subject to an asset freeze'],
          ['Nationality: Pakistan (PAK)'],['Country of birth: Italy'],
          ['Offence country: Canada','Category: Fraud'],['Country: IN','Category: Fraud']]
    s.add_document(cid,'Training.pdf',make_report(rows),ocr_enabled=False)
    records=client.get(f'/api/cases/{cid}').json()['candidates']
    assert len(records)==len(rows)
    views=[k['resolution']['focus'] for k in records]
    routes=[f['country']['route'] for f in views]
    assert [i+1 for i,r in enumerate(routes) if r=='other']==[1,13,18,19],routes
    assert [i+1 for i,r in enumerate(routes) if r=='unclear']==[6,7,12,17],routes
    assert [i+1 for i,f in enumerate(views) if f['priority']]==[4,5,10,14,15]
    assert all(f['country']['route']=='main' for f in views if f['priority'])
    assert views[10]['country']['status']=='same'
    assert any(v['label']=='Event location' and v['page']==3 for v in views[10]['country']['sources'])
    assert all(not k['decision'] and not k['review']['complete'] for k in records)
    s.update_profile(cid,dict(PROFILE,nationalities=['Greece']))
    changed=s.list_candidates(cid)
    assert changed[0]['resolution']['focus']['country']['status']=='same'
    assert changed[1]['resolution']['focus']['country']['route']=='other'
    assert not any(k['decision'] for k in changed)


def test_unknown_or_absent_customer_country_never_hides_a_result(case):
    _,s,cid=case
    s.add_document(cid,'Training.pdf',make_report([['Country: Canada'],['Country: Greece','Risk: Sanctions']]),ocr_enabled=False)
    for nationality in ([],['unconfirmed']):
        s.update_profile(cid,dict(PROFILE,nationalities=nationality))
        views=[k['resolution']['focus'] for k in s.list_candidates(cid)]
        assert all(v['country']['route']=='off' for v in views)
        assert views[1]['priority']


def test_report_search(case):
    c,s,cid=case
    s.add_document(cid,'Example.pdf',make_report([['Nationality: Cyprus'],[],[]]),ocr_enabled=False)
    base=f'/api/cases/{cid}'
    def status():
        return c.get(base).json()['resolution']['report_search']
    params={'token':status()['token']}
    assert params['token'] and status()['count']==2
    assert c.post(base+'/report-research',json=params).status_code==400
    preview = c.post('/api/disclosure/preview',json=dict(action='report_research',case_id=cid,params=params))
    assert preview.status_code==200,preview.text
    data=preview.json()
    queries=[q['value'] for q in data['items'][0]['data']]
    assert len(queries)==2 and all('Elena Varga' in q for q in queries)
    assert all(v not in str(queries) for v in ['Mohammed Ali','Nora Varga','2002','AB19872221'])
    request=dict(**params,disclosure_id=data['id'])
    def google(q,key):
        return [open_web.lead('Google via Serper','Elena Varga in Cyprus','https://example.org/a',q)]
    with patch.object(report.google_optional,'search',side_effect=google) as provider:
        job=c.post(base+'/report-research',json=request)
        assert job.status_code==200,job.text
        result=wait(c,job.json())
        assert result['status']=='completed',result
        assert [call.args[0] for call in provider.call_args_list]==queries
        assert c.post(base+'/report-research',json=request).status_code==400
    view=c.get(base).json()
    assert len(view['findings'])==1 and view['findings'][0]['verification']=='Search snippet only'
    assert status()['linked']==1 and status()['leads']==1
    assert status()['pending']==0 and resolution.latest(s,cid,'report_search_result')['complete']
    assert report.blocks_exclusion(s,cid)
    assert not any(k['decision'] for k in view['candidates'])


def test_search_keeps_unrelated_fields_private(case):
    c,s,cid=case
    s.add_document(cid,'Example.pdf',make_report([[]]),ocr_enabled=False)
    view=s.get_case(cid)
    for bad in ['Elena Varga daughter of Nora Varga','Father Mohammed Ali','Elena Varga 0123456']:
        view['candidates'][0]['name']=bad
        assert report._queries(view)==([],1)
    with patch.object(s.db,'get_secret',side_effect=ValueError('key unavailable')):
        assert not c.get(f'/api/cases/{cid}').json()['resolution']['report_search']['token']


def test_search_changed_unavailable_and_empty(case):
    c,s,cid=case
    s.add_document(cid,'Example.pdf',make_report([[],[]]),ocr_enabled=False)
    base=f'/api/cases/{cid}'
    def consent():
        token=c.get(base).json()['resolution']['report_search']['token']
        p=c.post('/api/disclosure/preview',json=dict(action='report_research',case_id=cid,params=dict(token=token)))
        return dict(token=token,disclosure_id=p.json()['id'])
    old=consent()
    s.update_profile(cid,dict(PROFILE,full_name='Elena Marie Varga'))
    with patch.object(report.google_optional,'search',side_effect=ValueError('network')) as provider:
        assert c.post(base+'/report-research',json=old).status_code==400
        provider.assert_not_called()
        failed=wait(c,c.post(base+'/report-research',json=consent()).json())
        assert failed['result']['error'] and report.blocks_exclusion(s,cid)
    with patch.object(report.google_optional,'search',return_value=[]):
        ok=wait(c,c.post(base+'/report-research',json=consent()).json())
        assert ok['result']['complete'] and ok['result']['leads']==0
    assert all(k['decision'] is None for k in s.list_candidates(cid))
    s.db.set_setting('app',dict(offline_mode=True,research_sources=[report.PROVIDER]))
    assert not c.get(base).json()['resolution']['report_search']['token']
