"""Browser (GUI) test of the guided review workflow. Requires: pip install playwright && playwright install chromium.
Skipped automatically when Playwright or a Chromium browser is unavailable."""
import os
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
        page.wait_for_function("document.querySelector('.page-view img')?.naturalWidth > 0")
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
        pw.expect(page.locator('.result-list')).to_contain_text('Conflicting details')
        for route in ['work','new','cases','case/1','analysis/1','match/1','reports','tools']:
            page.goto(server+'#/'+route)
            page.wait_for_function("document.querySelector('main')?.innerText.trim().length > 15")
            assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1')
        b.close()
    assert not errors, errors
