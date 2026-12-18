"""Windows Task Scheduler integration for unattended monitoring rescreens.

Creates a per-user daily task that runs AML Intelligence headless (`--monitor`): it rescreens cases whose review
date is due against the official lists, records differences and exits. Works while the main window is closed,
as long as the PC is on and the user is logged on (default Task Scheduler behaviour for per-user tasks).
"""
import subprocess
import sys
from pathlib import Path

TASK = 'AML Intelligence Monitoring'


def _command():
    if getattr(sys, 'frozen', False):
        return f'"{sys.executable}" --monitor'
    exe = Path(sys.executable)
    pyw = exe.with_name('pythonw.exe')
    launcher = Path(__file__).resolve().parents[1] / 'launcher.py'
    return f'"{pyw if pyw.exists() else exe}" "{launcher}" --monitor'


def supported():
    return sys.platform == 'win32'


def _run(args):
    return subprocess.run(['schtasks', *args], capture_output=True, text=True, timeout=30,
                          creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))


def enable(time_hhmm='07:30'):
    if not supported():
        raise RuntimeError('Scheduled monitoring uses Windows Task Scheduler and is available on Windows only.')
    h, m = time_hhmm.split(':')
    if not (0 <= int(h) < 24 and 0 <= int(m) < 60):
        raise ValueError('Use HH:MM')
    r = _run(['/Create', '/F', '/SC', 'DAILY', '/ST', f'{int(h):02d}:{int(m):02d}', '/TN', TASK, '/TR', _command()])
    if r.returncode:
        raise RuntimeError('Task Scheduler refused the task: ' + (r.stderr or r.stdout).strip()[:300])
    return status()


def disable():
    if supported():
        _run(['/Delete', '/F', '/TN', TASK])
    return status()


def status():
    if not supported():
        return dict(supported=False, enabled=False, message='Windows Task Scheduler is not available on this operating system.')
    r = _run(['/Query', '/TN', TASK, '/FO', 'LIST', '/V'])
    if r.returncode:
        return dict(supported=True, enabled=False, message='No scheduled monitoring task.')
    info = {}
    for line in r.stdout.splitlines():
        if ':' in line:
            k, v = line.split(':', 1)
            info[k.strip()] = v.strip()
    return dict(supported=True, enabled=True, next_run=info.get('Next Run Time'), last_run=info.get('Last Run Time'),
                last_result=info.get('Last Result'), status=info.get('Status'), command=info.get('Task To Run'),
                message='Daily rescreen scheduled in Windows Task Scheduler.')
