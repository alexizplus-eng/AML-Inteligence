"""Fictional browser acceptance checks. Run from the repository root, never on a customer case."""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / d) for d in ('backend', 'tests', 'tests/legacy')]


def providers(p, base):
    from aml_intel.ingestion import providers,reader,parser
    from aml_intel.identity import engine
    p.set_default_timeout(45000)
    samples=[Path('samples',name).resolve() for name in ['Fictional_Bridger_Report.pdf','Fictional_World-Check_Report.pdf','Fictional_WorldCompliance_Profile.pdf']]
    p.locator('#pdf').set_input_files(samples)
    p.locator('#files .file').nth(2).wait_for()
    docs=p.evaluate("state.docs.map(d=>({provider:d.provider, count:d.count,customer:d.customer,id:d.id}))")
    p.locator('#input-full_name').fill('Elena Varga')
    p.locator('#input-dob').fill('1987-08-26')
    p.locator('#compare').click()
    p.locator('#results').wait_for()
    profile=p.evaluate('profile()')
    rows=p.evaluate('state.rows')
    assert len(rows)==3
    for file,d in zip(samples,docs,strict=True):
        res=parser.parse(reader._extract(file.read_bytes()))
        assert d['provider']==res['provider_hint']
        assert d['count']==len(res['candidates'])==1
        assert d['customer']==providers.customer_profile(res.get('customer',{})),d['provider']
        k=res['candidates'][0]
        row=next(x for x in rows if x['doc']==d['id'])
        assert row['name']==k['name'] and row['pages']==k['pages']
        assert row['references']==[a['value'] for a in k['attributes'].get('reference_id',[])]
        fields=engine.assess(profile,k)['attributes']
        for f,other in zip(fields,row['fields'],strict=True):
            assert f==other,(d['provider'],f['label'],f,other)
        print('PASS customer, pages, references, all comparison fields',d['provider'],len(fields))


def family(p, base):
    from test_resolution import report
    p.set_default_timeout(120000)
    rows=[['Date of birth: 2002-08-26'],['Mother name: Nora Varga'],['Occupation: Member of Parliament in 2010'],['Father name: Mohammed Al Zar'],['Relationship: Son of Mohammed Al Zar']]+[[] for _ in range(358)]
    p.locator('#pdf').set_input_files(dict(name='Training report.pdf',mimeType='application/pdf',buffer=report(rows)))
    p.locator('#files .file').first.wait_for()
    for k,v in dict(full_name='Elena Varga',dob='2002-08-26',father_name='Mohammed Ali',mother_name='Nora Varga').items():
        p.locator('#input-'+k).fill(v)
    p.locator('#compare').click()
    p.locator('#results').wait_for()
    summary=p.evaluate("state.rows.filter(x=>x.seq<6).map(x=>[x.seq,x.focus.bucket,x.focus.reason])")
    print(summary,flush=True)
    assert len(summary)==5
    for seq,bucket,reason in summary:
        if seq==3:assert '2010' in reason
        if seq in [4,5]:assert 'Al Zar' in reason
    assert p.evaluate("state.rows.length")==363
    p.locator('#tabs button').nth(3).click()
    print(p.locator('#rows').inner_text()[:250],flush=True)
    assert p.locator('.cluster').count()==1
    p.locator('.cluster summary').click()
    p.locator('.cluster .record').nth(29).wait_for()
    assert p.locator('.cluster .record').count()==30
    p.locator('.cluster').get_by_text('Show more',exact=False).click()
    assert p.locator('.cluster .record').count()==60
    print('PASS dates, family, name-only group, expansion')
    p.locator('.cluster .record button').nth(38).click()
    p.locator('dialog .original img').wait_for()
    p.locator('textarea').fill('Revisit when a source is available.')
    p.locator('#close').click()
    assert p.locator('.cluster .record').count()==60 and p.locator('.cluster').get_attribute('open') is not None
    p.locator('.cluster .record').nth(38).get_by_text('Working note added').wait_for()
    p.evaluate("window.print=()=>{}")
    p.locator('#print').click()
    assert p.locator('#printview article').count()==363
    assert 'Mohammed Al Zar' in p.locator('#printview').text_content()
    print('PASS cluster position, note and printable coverage')


def priorities(p, base):
    from test_triage import report
    p.set_default_timeout(120000)
    p.locator('#pdf').set_input_files(dict(name='Large.pdf',mimeType='application/pdf',buffer=report(363)))
    p.locator('#files .file').first.wait_for()
    p.locator('#input-full_name').fill('Elena Varga')
    p.locator('#input-dob').fill('1987-08-26')
    p.locator('#compare').click()
    p.locator('#results').wait_for()
    print('large',p.locator('#results').inner_text()[:460],flush=True)
    rows=p.evaluate('state.rows.map(r=>[r.seq,r.focus.priority,r.status,r.focus.bucket])')
    assert sorted(x[0] for x in rows)==list(range(1,364))
    assert sorted(x[0] for x in rows if x[1])==list(range(30,55))
    assert not any(x[2] in ('positive','cleared') for x in rows)
    print('PASS 363 unique records and 25 correct priorities')


def scans(p, base):
    from helpers import make_pdf
    from aml_intel.ingestion import reader
    p.set_default_timeout(60000)
    sample=make_pdf([['TRAINING EXAMPLE','Full name: Elena Varga','Date of birth: 26/08/2002',"Father's name: Mohammed Ali","Mother's name: Nora Varga"]])
    png=reader.render_page_png(sample,1)
    p.locator('#identity').set_input_files(dict(name='Training.png',mimeType='image/png',buffer=png))
    p.locator('.verify').first.wait_for()
    values=p.locator('.verify input[type=text]').evaluate_all('(es)=>es.map(e=>e.value)')
    print(values,flush=True)
    assert 'Mohammed Ali' in values and 'Nora Varga' in values
    assert p.locator('#input-father_name').input_value()==''
    for tick in p.locator('.verify input[type=checkbox]').all():tick.check()
    p.locator('dialog .original img').wait_for()
    p.locator('dialog button.primary').click()
    assert p.locator('#input-mother_name').input_value()=='Nora Varga'
    assert p.locator('#input-father_name').input_value()=='Mohammed Ali'
    print('PASS confirmed parent fields from English OCR')
    p.locator('#identity').set_input_files(dict(name='Training.pdf',mimeType='application/pdf',buffer=sample))
    p.locator('dialog .original img').wait_for()
    assert p.locator('.verify input[type=text]').evaluate_all('(es)=>es.map(e=>e.value)')==['Elena Varga','26/08/2002','Mohammed Ali','Nora Varga']
    p.locator('.verify input[type=checkbox]').first.check()
    p.locator('.verify input[type=text]').first.fill('No changes')
    assert p.locator('dialog button.primary').is_disabled()
    print('PASS ID PDF visible, edits require confirmation')


def coverage(p, base):
    p.set_default_timeout(60000)
    files=[Path('samples',name).resolve() for name in ['Test_Wrong_Candidate_Count.pdf','Test_Embedded_Instructions.pdf','Test_Scanned_Report.pdf']]
    p.locator('#pdf').set_input_files(files)
    p.locator('#files .file').nth(2).wait_for()
    docs=p.evaluate("state.docs.map(d=>({flagged:d.flagged, count:d.count, declared:d.declared,warnings:d.warnings,scanned:d.scanned}))")
    print(docs,flush=True)
    assert docs[0]['warnings']
    assert docs[1]['flagged']
    assert docs[2]['scanned']>=1
    p.locator('#pdf').set_input_files(files[0])
    p.locator('#error').wait_for()
    assert 'already in this case' in p.locator('#error').inner_text()
    p.locator('#pdf').set_input_files(dict(name='Bad.pdf',mimeType='application/pdf',buffer=b'No PDF here'))
    p.wait_for_function("!state.busy && $('error').textContent.includes('Bad.pdf')")
    assert p.evaluate('state.docs.length')==3
    print('PASS duplicate and invalid upload, prior records intact')
    p.locator('#input-full_name').fill('Training Test')
    p.locator('#compare').click()
    p.locator('#results').wait_for()
    assert p.locator('#warnings details').get_attribute('open') is not None
    print('PASS coverage warning open')


def saved_case(p, base):
    p.screenshot(path=base/'start.png')
    p.locator('#sample').click()
    p.locator('#results').wait_for()
    print('Summary',p.locator('#results').inner_text()[:750],flush=True)
    p.screenshot(path=base/'review.png')
    assert p.locator('.record').count()==3
    p.locator('.record button').nth(1).click()
    p.locator('.original img').wait_for()
    p.screenshot(path=base/'evidence.png')
    p.locator('textarea').fill('Training only / verify original events')
    p.locator('#close').click()
    p.locator('#save').click()
    p.locator('#input-pass').fill('Fictional test secret 123')
    p.locator('#input-pass2').fill('Fictional test secret 123')
    with p.expect_download() as info:
        p.get_by_text('Download encrypted case').click()
    case=base/'testing.amlcase'
    info.value.save_as(case)
    data=case.read_bytes()
    assert b'Farid' not in data and b'Training only' not in data and b'%PDF-' not in data
    p.reload()
    p.locator('body[data-ready=true]').wait_for()
    p.locator('#casefile').set_input_files(case)
    p.locator('#input-pass').fill('Wrong password!')
    p.get_by_text('Open and recheck').click()
    p.get_by_text('Could not open this case.',exact=False).wait_for()
    p.locator('#input-pass').fill('Fictional test secret 123')
    p.get_by_text('Open and recheck').click()
    p.locator('#results').wait_for()
    p.locator('.record').nth(1).get_by_text('Working note added').wait_for()
    p.locator('.record button').nth(1).click()
    assert p.locator('textarea').input_value().startswith('Training only')
    p.locator('#close').click()
    for w,h in [(1280,720),(1366,768),(960,800),(390,844)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),w
    print('PASS demo, save, wrong password, re-open reports, notes, responsive')


def exclusions(p, base):
    from helpers import make_pdf
    pair=['Date of birth: 1961-03-19','National ID: FG92348710']
    rows=[[],pair,['Occupation: Member of Parliament in 2010'],['Offense date: 2010'],
          ['Aliases: Mohammed Khan'],pair+['Category: PEP'],pair+['Offence date: 2010'],
          ['Date of birth: 2002-08-26'],pair+['Category: Sanctions']]
    pages=[]
    for i,details in enumerate(rows):
        if i%5==0:
            pages.append([f'{len(rows)} matches found'] if not i else [])
        pages[-1].extend([f'Match {i+1}: Muhammad Ali Khan','Entity type: Individual',
                          f'Reference ID: R-{1001+i}',*details])
    p.locator('#pdf').set_input_files(dict(name='Training.pdf',mimeType='application/pdf',buffer=make_pdf(pages)))
    p.locator('#files .file').first.wait_for()
    for k,v in dict(full_name='Mohammed Khan',dob='2002-08-26',number='AB19872221',numberType='National ID').items():
        p.locator('#input-'+k).fill(v)
    p.locator('#compare').click()
    p.locator('#results').wait_for()
    def selected():
        return p.evaluate('state.rows.filter(r=>r.closed).map(r=>r.seq).sort()')
    print('Eligible for checked review',p.evaluate('state.rows.map(r=>[r.seq,r.focus.bucket,r.reviewable])'),flush=True)
    assert selected()==[]
    assert p.evaluate('state.rows.filter(r=>r.reviewable).map(r=>r.seq).sort()')==[2,7]
    p.locator('#tabs button').filter(has_text='Names & dates').click()
    assert '2010' in p.locator('#rows').inner_text() and 'additional name' in p.locator('#rows').inner_text().lower()
    p.get_by_role('button',name='Review exclusions (2)').click()
    p.locator('dialog .original img').wait_for()
    p.locator('#input-reviewer').fill('Training analyst')
    p.locator('#input-proof').fill('Fictional registry XX-CIVIL, page 1')
    for c in p.locator('.verify-record input').all():
        c.check()
    assert p.locator('dialog button.primary').is_disabled()
    p.locator('dialog input[type=checkbox]').last.check()
    p.get_by_role('button',name='Record 2 false positives').click()
    assert selected()==[2,7]
    assert '7 open' in p.locator('#totals').inner_text()
    p.locator('#save').click()
    secret='Synthetic only 8912'
    p.locator('#input-pass').fill(secret)
    p.locator('#input-pass2').fill(secret)
    with p.expect_download() as info:
        p.get_by_text('Download encrypted case').click()
    saved=base/'local.amlcase'
    info.value.save_as(saved)
    assert b'Training analyst' not in saved.read_bytes()
    p.reload()
    p.locator('body[data-ready=true]').wait_for()
    p.locator('#casefile').set_input_files(saved)
    p.locator('#input-pass').fill(secret)
    p.get_by_text('Open and recheck').click()
    p.locator('#results').wait_for()
    assert selected()==[2,7]
    p.locator('#tabs button').filter(has_text='False positives').click()
    p.locator('.record button').first.click()
    p.get_by_role('button',name='Reopen record').click()
    assert len(selected())==1
    p.locator('#edit').click()
    p.locator('#input-dob').fill('2003-08-26')
    p.locator('#compare').click()
    p.locator('#results').wait_for()
    assert selected()==[] and p.evaluate('state.events.length')==4
    p.get_by_role('button',name='Decision history').click()
    assert 'Reopened' in p.locator('dialog').inner_text()
    assert 'Training analyst' in p.locator('dialog').inner_text()
    print('PASS name and age flags, exclusions, encrypted restore, manual and automatic reopening')


def country_focus(p, base):
    from test_resolution import report
    details=[['Country: Canada','Category: Fraud'],['Nationality: CYP','Category: Fraud'],
             ['Country: Canada','Category: Sanctions'],['Country: France','Reason listed: Terrorism'],
             ['Risk: Fraud'],['Country: India','Date of birth: 2002-08-26'],
             ['Nationality: Pakistan; United States'],['Country: South Africa'],
             ['Country: Italy','Notes: Listed by OFAC'],['Category: Terrorism'],
             ['Country: Canada','Category: PEP'],['Country: UK','Incident country: Cyprus'],
             ['Nationality: Canada; Unrecognised'],['Offence country: Canada','Category: Fraud']]
    p.locator('#pdf').set_input_files(dict(name='Training.pdf',mimeType='application/pdf',buffer=report(details)))
    p.locator('#files .file').first.wait_for()
    for k,v in dict(full_name='Elena Varga',dob='2002-08-26',nationalities='Cyprus; Pakistan',residence_country='ZA').items():
        p.locator('#input-'+k).fill(v)
    p.locator('#compare').click()
    p.locator('#results').wait_for()
    def ids():
        return p.evaluate('byGroup(state.group).map(r=>r.seq)')
    print('Main view',ids(),flush=True)
    assert sorted(ids())==[2,3,4,6,7,8,9,10,11,12]
    assert sorted(ids()[:4])==[3,4,9,10]
    assert p.locator('#rows .record').first.inner_text().find('Priority alert')!=-1
    p.get_by_role('button',name='Check 4 priority alerts').click()
    assert sorted(ids())==[3,4,9,10]
    def group(title):
        p.locator('#tabs button').filter(has_text=title).click()
    group('Other countries')
    assert sorted(ids())==[1,14]
    p.locator('#rows .record button').first.click()
    p.locator('dialog .original img').wait_for()
    assert 'Canada' in p.locator('dialog').inner_text()
    p.locator('dialog .callout button').first.click()
    p.locator('dialog .original img').wait_for()
    p.locator('#close').click()
    group('Country unclear')
    assert sorted(ids())==[5,13]
    group('All records')
    assert len(ids())==14 and p.evaluate('state.events.length')==0
    p.locator('.country-switch input').uncheck()
    assert p.locator('#tabs').get_by_text('Risk flags',exact=False).count()==1
    p.locator('#edit').click()
    p.locator('#input-nationalities').fill('Canada')
    p.locator('#input-residence_country').fill('')
    p.locator('#compare').click()
    p.locator('#results').wait_for()
    assert 1 in ids() and 2 not in ids() and sorted(ids()[:4])==[3,4,9,10]
    assert p.evaluate('state.events.length')==0
    print('PASS same and other countries, unclear, priority alerts, source pages, profile edit and no exclusions')


def verify(file, base, check):
    # A disposable profile keeps all activity separate from the user's signed-in browser.
    profile = base / 'profile'
    proc = subprocess.Popen([os.environ['AML_E2E_CHROME'], '--headless=new', '--disable-gpu',
                             '--disable-extensions', '--no-first-run', '--disable-background-networking',
                             '--user-data-dir='+str(profile), '--remote-debugging-address=127.0.0.1',
                             '--remote-debugging-port=0', 'about:blank'], stdout=subprocess.DEVNULL,
                            stderr=subprocess.DEVNULL, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    try:
        active = profile / 'DevToolsActivePort'
        for _ in range(150):
            if active.exists():
                break
            time.sleep(.12)
        port = active.read_text().splitlines()[0]
        with sync_playwright() as pw:
            browser = pw.chromium.connect_over_cdp('http://127.0.0.1:'+port,timeout=16000)
            try:
                print('Checking',check.__name__,flush=True)
                p = browser.contexts[0].new_page()
                p.set_default_timeout(45000)
                p.set_viewport_size(dict(width=1366,height=768))
                req,errors = [],[]
                p.on('request',lambda r:req.append(r.url[:100]) if r.url.startswith(('http:','https:')) else None)
                p.on('pageerror',lambda e:errors.append(str(e)))
                p.goto(file.as_uri())
                p.locator('body[data-ready=true]').wait_for()
                check(p,base)
                assert not req and not errors,(req,errors)
                p.close()
                print('PASS',check.__name__,'no external HTTP(S) requests or page errors',flush=True)
            finally:
                browser.close()
    finally:
        if proc.poll() is None:
            proc.terminate()
            proc.wait(timeout=10)


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('file',type=Path)
    target = args.parse_args().file.resolve(strict=True)
    os.chdir(ROOT)
    for check in (country_focus, exclusions, providers, family, priorities, scans, coverage, saved_case):
        with tempfile.TemporaryDirectory(prefix='aml-check-',ignore_cleanup_errors=True) as folder:
            verify(target,Path(folder),check)
