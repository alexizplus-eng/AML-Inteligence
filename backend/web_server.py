"""AML Intelligence — web version server (any browser, no installation on the analyst's computer).

    python backend/web_server.py                 # http://localhost:8080 on this computer only
Settings come from environment variables (see .env.example): AML_HOST, AML_PORT, AML_DATA_DIR, AML_ALLOWED_HOSTS,
AML_TRUSTED_PROXIES, AML_SESSION_MINUTES, AML_SESSION_MAX_HOURS, AML_REQUIRE_MFA, AML_DATA_KEY_FILE, AML_TLS_CERT / AML_TLS_KEY.
Behind a reverse proxy (Caddy in docker-compose.yml) HTTPS is handled by the proxy. Without a proxy, give AML_TLS_CERT and
AML_TLS_KEY to serve HTTPS directly. Plain HTTP is accepted only for localhost.
"""
import logging
import os
import sys
from pathlib import Path


def already_running(host, port):
    """Return the version of an AML Intelligence server already listening on this port, '' for another program, None if free."""
    import json
    import socket
    import urllib.request
    probe = '127.0.0.1' if host in ('0.0.0.0', '::', '') else host
    try:
        with socket.create_connection((probe, port), timeout=1):
            pass
    except OSError:
        return None
    try:
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))      # local check only, never through a proxy
        with opener.open(f'http://{probe}:{port}/api/health', timeout=2) as r:
            return json.loads(r.read().decode('utf-8')).get('version') or ''
    except Exception:
        return ''


def main():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    os.environ['AML_MODE'] = 'web'
    import uvicorn
    from aml_intel import config
    host, port = os.environ.get('AML_HOST', '127.0.0.1'), int(os.environ.get('AML_PORT', '8080'))
    other = already_running(host, port)
    if other is not None:
        print()
        print('  ' + '=' * 74)
        if other:
            print(f'  AML Intelligence {other} is ALREADY RUNNING on port {port} (this copy is {config.VERSION}).')
            if other != config.VERSION:
                print('  The browser keeps talking to that older server, so updates do not appear.')
            else:
                print('  It is the current version: you can keep using it in the browser.')
        else:
            print(f'  Port {port} is already used by another program.')
        print('  Close every black "AML Intelligence" window. If none is open: Task Manager ->')
        print('  Details -> select python.exe -> End task. Then start START_WEB.bat again.')
        print('  ' + '=' * 74)
        sys.exit(1)
    from aml_intel.api.app import create_app
    data = config.data_dir()
    (Path(data) / 'logs').mkdir(parents=True, exist_ok=True)
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(name)s: %(message)s',
                        handlers=[logging.FileHandler(Path(data) / 'logs' / 'web.log', encoding='utf-8'), logging.StreamHandler(sys.stdout)])
    app = create_app(start_scheduler=True, mode='web')
    if app.state.accounts.count() == 0:
        logging.warning('No user account exists yet. Create the first Admin:  python -m aml_intel.admin create-user --role Admin')
    tls = dict(ssl_certfile=os.environ['AML_TLS_CERT'], ssl_keyfile=os.environ['AML_TLS_KEY']) if os.environ.get('AML_TLS_CERT') else {}
    logging.info('%s %s (web version) on %s://%s:%s — data: %s', config.APP_NAME, config.VERSION, 'https' if tls else 'http', host, port, data)
    uvicorn.run(app, host=host, port=port, proxy_headers=False, server_header=False, log_level='info', **tls)


if __name__ == '__main__':
    main()
