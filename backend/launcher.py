"""AML Intelligence desktop launcher.

* Normal start: local server on 127.0.0.1 (random free port) + a dedicated Microsoft Edge/Chrome app window.
  Closing the window (or "Quit" in the app) stops the application. No console window is needed (pythonw / exe).
* `--monitor`: headless scheduled rescreen of due cases (used by Windows Task Scheduler), then exit.
Logs: <data folder>\\logs\\app.log
"""
import logging
import multiprocessing
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path


def find_browser():
    candidates = []
    if sys.platform == 'win32':
        for base in (os.environ.get('ProgramFiles(x86)'), os.environ.get('ProgramFiles'), os.environ.get('LOCALAPPDATA')):
            if base:
                candidates += [Path(base) / 'Microsoft/Edge/Application/msedge.exe', Path(base) / 'Google/Chrome/Application/chrome.exe']
    for name in ('msedge', 'microsoft-edge', 'google-chrome', 'chromium', 'chromium-browser', 'chrome'):
        p = shutil.which(name)
        if p:
            candidates.append(Path(p))
    return next((str(c) for c in candidates if c and Path(c).exists()), None)


def message_box(text, title='AML Intelligence'):
    if sys.platform == 'win32':
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(None, text, title, 0x10)
            return
        except Exception:
            pass
    if sys.stderr:
        print(text, file=sys.stderr)


def setup_logging(data_dir):
    handlers = [logging.FileHandler(Path(data_dir) / 'logs' / 'app.log', encoding='utf-8')]
    if sys.stdout:
        handlers.append(logging.StreamHandler(sys.stdout))
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s: %(message)s', handlers=handlers, force=True)
    return logging.getLogger('aml')


def run_monitor(log):
    from aml_intel import bulk, config
    from aml_intel.services import Services
    svc = Services(config.data_dir())
    st = svc.db.get_setting('app', {}) or {}
    res = bulk.rescreen(svc, None, None, float(st.get('threshold', 0.85)), bool(st.get('offline_mode')), scheduled=True)
    log.info('Scheduled monitoring: %s case(s), %s with changes', res['cases'], len(res['alerts']))
    return 0


def prepare_demo(svc):
    """Keep the rehearsal away from regular cases, credentials and scheduled work."""
    from aml_intel.demo import generate
    settings = svc.db.get_setting('app', {}) or {}
    settings.update(offline_mode=True, auto_official_logo=False, monitoring_on_start=False)
    svc.db.set_setting('app', settings)
    return generate.load(svc)


def main():
    multiprocessing.freeze_support()
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from aml_intel import config
    rehearsal = '--demo' in sys.argv
    if rehearsal:
        os.environ['AML_DATA_DIR'] = str(Path(os.environ.get('LOCALAPPDATA') or Path.home()) / 'AML_Intelligence_Demo_2_3')
        from aml_intel.storage.db import SECRET_ENV
        for key in ('AML_DATA_KEY_FILE', *SECRET_ENV.values()):
            os.environ.pop(key, None)
    log = setup_logging(config.data_dir())
    if '--monitor' in sys.argv:
        try:
            sys.exit(run_monitor(log))
        except Exception:
            log.exception('Scheduled monitoring failed')
            sys.exit(1)
    from aml_intel.desktop_session import DesktopInstance, DesktopWindows
    instance = DesktopInstance(config.data_dir())
    listener = None
    try:
        if not instance.claim():
            log.info('Requested a window from the current desktop service')
            return
        import uvicorn
        from aml_intel.api.app import create_app
        stop = threading.Event()
        windows = DesktopWindows(stop)
        listener = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        listener.bind(('127.0.0.1', int(os.environ.get('AML_PORT') or 0)))
        port = listener.getsockname()[1]
        app = create_app(allowed_hosts={'127.0.0.1', 'localhost'}, on_shutdown=stop.set, start_scheduler=not rehearsal,
                         fetch_logo=not rehearsal, mode='desktop', desktop_windows=windows)
        demo_id = prepare_demo(app.state.svc) if rehearsal else None
        server = uvicorn.Server(uvicorn.Config(app, host='127.0.0.1', port=port, log_config=None, log_level='warning', access_log=False, timeout_graceful_shutdown=5))
        t = threading.Thread(target=server.run, kwargs={'sockets':[listener]}, daemon=True)
        t.start()
        url = f'http://127.0.0.1:{port}/'
        for _ in range(150):
            try:
                with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(url + 'api/health',timeout=1):
                    pass
                break
            except Exception:
                time.sleep(0.1)
        else:
            raise RuntimeError('The local server did not start. See logs\\app.log in the data folder.')
        log.info('%s %s running at %s (data: %s)', config.APP_NAME, config.VERSION, url, config.data_dir())
        if demo_id:
            url += '#/work'
        browser = None if os.environ.get('AML_NO_APP_WINDOW') else find_browser()
        profile = config.data_dir() / 'browser-profile'

        def open_window():
            windows.opening()
            if browser:
                subprocess.Popen([browser, f'--app={url}', f'--user-data-dir={profile}', '--no-first-run',
                                  '--no-default-browser-check', '--disable-features=Translate', '--window-size=1500,950'])
            else:
                webbrowser.open(url)

        open_window()
        while t.is_alive() and not stop.wait(0.35):
            if instance.requested() and time.monotonic()-windows.opened >= 3:
                try:
                    open_window()
                except OSError:
                    log.exception('Could not open another window')
            if windows.expired() and not app.state.jobs.active():
                log.info('No desktop windows remain. Stopping local service.')
                break
        if not t.is_alive() and not stop.is_set():
            raise RuntimeError('The desktop service stopped unexpectedly. Reopen AML Intelligence.')
        stop.set()
        server.should_exit = True
        t.join(8)
    except Exception as e:
        log.exception('Start-up failed')
        message_box(f'AML Intelligence could not start:\n\n{e}\n\nDetails: {config.data_dir() / "logs" / "app.log"}')
        sys.exit(1)
    finally:
        if listener is not None:
            listener.close()
        instance.close()


if __name__ == '__main__':
    main()
