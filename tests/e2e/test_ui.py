"""Browser (GUI) test of the guided review workflow. Requires: pip install playwright && playwright install chromium.
Skipped automatically when Playwright or a Chromium browser is unavailable."""
import os
import re
import shutil
import socket
import threading
import time

import pytest

pw = pytest.importorskip('playwright.sync_api')


def _browser_path():
    for p in (os.environ.get('AML_E2E_CHROME'), shutil.which('google-chrome'), shutil.which('chromium'), shutil.which('msedge')):
        if p:
            return p
    return None


@pytest.fixture(scope='module')
def server(tmp_path_factory):
    import uvicorn
    from aml_intel.api.app import create_app
    s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
    app = create_app(tmp_path_factory.mktemp('data'), allowed_hosts={'127.0.0.1'}, fetch_logo=False, start_scheduler=False)
    app.state.svc.db.set_setting('app', dict(offline_mode=True, monitoring_on_start=False, auto_official_logo=False))
    srv = uvicorn.Server(uvicorn.Config(app, host='127.0.0.1', port=port, log_level='error'))
    t = threading.Thread(target=srv.run, daemon=True); t.start()
    time.sleep(1.5)
    yield f'http://127.0.0.1:{port}/'
    srv.should_exit = True


@pytest.mark.parametrize('size', [(1600, 1000), (1366, 768), (1280, 720)])
def test_demo_workflow_in_browser(server, size):
    errors = []
    with pw.sync_playwright() as p:
        try:
            b = p.chromium.launch(executable_path=_browser_path(), chromium_sandbox=True)
        except Exception as e:  # pragma: no cover
            pytest.skip(f'No Chromium available: {e}')
        page = b.new_page(viewport={'width': size[0], 'height': size[1]})
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(server)
        page.on('dialog', lambda d: d.accept())
        page.get_by_role('button', name='Explore four similar names').click()
        page.locator('.case-links button').first.click()
        pw.expect(page.locator('.result-item')).to_have_count(2)
        assert 'Insufficient information' not in page.locator('main').inner_text()
        page.locator('.compare-wrap .pg').first.click()
        source=page.locator('.page-view img')
        pw.expect(source).to_have_attribute('alt', 'Page 1 of Fictional_Demo_Screening_Report.pdf')
        # wait_for_function compiles a string in the page, blocked by the application's CSP.
        assert source.evaluate("async img => { await img.decode(); return img.naturalWidth }") > 0
        page.keyboard.press('Escape')

        def decision():
            page.locator('.review-lead .primary').click()
            return page.locator('.decision-form textarea')

        note=decision()
        page.locator('.decision-opt').nth(1).click()
        note.fill('Passport number agrees. Date order ambiguous. Certified copy requested.')
        # Close and switch before the debounce interval expires.
        with page.expect_response(lambda r:r.url.endswith('/draft') and r.request.method=='PUT') as draft:
            page.keyboard.press('Escape')
            page.keyboard.press('Alt+ArrowDown')
        assert draft.value.ok
        pw.expect(decision()).to_have_value('')
        page.keyboard.press('Escape')
        page.keyboard.press('Alt+ArrowUp')
        assert decision().input_value().startswith('Passport number')
        with page.expect_response(lambda r:r.url.endswith('/decisions')) as saved:
            page.get_by_role('button', name='Save decision').click()
        assert saved.value.ok
        page.reload()
        pw.expect(page.locator('.review-lead')).to_contain_text('Certified copy requested.')
        page.locator('.queue-tabs button').nth(1).click()
        pw.expect(page.locator('.result-item')).to_have_count(2)
        # A conflicting identifier is a lead for exclusion, never a completed decision.
        conflict = page.locator('.result-item').filter(has_text='Aleksandra Konstantinova')
        pw.expect(conflict).to_contain_text('Likely false positive')
        pw.expect(conflict).to_contain_text('Priority')
        pw.expect(page.locator('.result-item').filter(has_text='A. Konstantinou')).to_contain_text('Needs evidence')
        conflict.click()
        pw.expect(page.locator('.review-lead')).to_contain_text('Check the conflicting identifiers')
        for route in ['work','new','cases','case/1','analysis/1','match/1','reports','tools']:
            page.goto(server+'#/'+route)
            pw.expect(page.locator('main')).to_contain_text(re.compile(r'\S[\s\S]{14,}\S'), use_inner_text=True)
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1')
        b.close()
    assert not errors, errors


def test_new_case_to_grouped_screening(server):
    from test_resolution import report
    pdf = report([['Date of birth: 2002-08-26'], ['Mother name: Nora Varga'],
                  ['Occupation: Member of Parliament in 2010'], ['Father name: Mohammed Al Zar'],
                  ['Relationship: Son of Mohammed Al Zar']] + [[] for _ in range(358)])
    with pw.sync_playwright() as p:
        try:
            b = p.chromium.launch(executable_path=_browser_path(), chromium_sandbox=True)
        except Exception as e:
            pytest.skip(f'No Chromium available: {e}')
        page = b.new_page(viewport={'width': 1366, 'height': 768})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(server + '#/new')
        page.get_by_label('Full legal name').fill('Elena Varga')
        page.get_by_label('Date of birth').fill('2002-08-26')
        page.get_by_label(re.compile('Father.s name')).fill('Mohammed Ali')
        page.get_by_label(re.compile('Mother.s name')).fill('Nora Varga')
        page.locator('input[type=file]').set_input_files(dict(name='Training.pdf', mimeType='application/pdf', buffer=pdf))
        page.get_by_role('button', name='Create case and analyse').click()
        nav = page.get_by_role('navigation', name='Screening groups')
        nav.wait_for(timeout=120000)
        pw.expect(page.locator('.screen-title')).to_contain_text('363 open')
        pw.expect(page.locator('.screen-line')).to_have_count(2)
        nav.get_by_text('Risk flags').click()
        pw.expect(page.locator('.screen-list')).to_contain_text('Age 7–8 in 2010')
        nav.get_by_text('Differences').click()
        pw.expect(page.locator('.screen-line')).to_have_count(2)
        pw.expect(page.locator('.screen-list')).to_contain_text('Mohammed Al Zar')
        nav.get_by_text('Name only').click()
        page.locator('.screen-cluster summary').click()
        pw.expect(page.locator('.screen-cluster .screen-line')).to_have_count(358)
        page.reload()
        pw.expect(page.locator('.screen-title')).to_contain_text('363 open', timeout=20000)
        pw.expect(page.locator('.screen-line')).to_have_count(2)
        # A second report contains repeated names with two distinct risk categories.
        from test_triage import report as bridger_report
        page.locator('.screen-focus').get_by_role('button', name='Reports', exact=True).click()
        page.locator('input[type=file]').first.set_input_files(dict(
            name='Additional.pdf', mimeType='application/pdf', buffer=bridger_report(56)))
        page.get_by_role('button', name='Check alerts').click(timeout=60000)
        first = page.locator('.screen-cluster summary').first
        pw.expect(first).to_contain_text('25 records')
        pw.expect(first).to_contain_text('Enforcement:Terrorism')
        pw.expect(first).not_to_contain_text('PEP: Family Member')
        b.close()
        assert not errors, errors
