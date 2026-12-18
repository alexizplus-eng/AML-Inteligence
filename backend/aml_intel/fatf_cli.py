"""Headless FATF check for Windows Task Scheduler (or cron): python -m aml_intel.fatf_cli check

Runs the same FATF check as the application (official FATF pages only, robots.txt obeyed), refreshes the two FATF
publication channels, recalculates the application's country risk scores and writes today's summary to
<data folder>/exports/fatf/FATF_summary_YYYY-MM-DD.txt. Nothing is sent anywhere else. Exit code 0 = check succeeded,
1 = check failed (the summary then says that today's result is unknown), 2 = switched off (offline mode or news off).
"""
import sys

from . import config
from .fatf import FatfMonitor
from .news.service import NewsService
from .services import Services


def main(argv=None):
    argv = list(sys.argv[1:] if argv is None else argv)
    cmd = argv[0] if argv else 'check'
    if cmd not in ('check', 'summary'):
        print('Usage: python -m aml_intel.fatf_cli [check|summary]')
        return 2
    data_dir = config.data_dir()
    svc = Services(data_dir)
    news = NewsService(svc.db, data_dir)
    fatf = FatfMonitor(svc.db, news=news)
    out_dir = data_dir / 'exports' / 'fatf'
    out_dir.mkdir(parents=True, exist_ok=True)
    code = 0
    if cmd == 'check':
        app_settings = svc.db.get_setting('app', {}) or {}
        if app_settings.get('offline_mode'):
            print('Offline mode is on in Application Settings — FATF was not checked.')
            return 2
        r = fatf.check(actor='scheduled-task')
        print(f'FATF check: {r["status"]}' + (f' — {"; ".join(r["errors"])}' if r.get('errors') else ''))
        code = 0 if r['status'] == 'ok' else 1
        if news.settings()['enabled']:
            for sid in ('fatf_publications', 'fatf_jurisdictions'):
                try:
                    res = news.refresh(sid, actor='scheduled-task')
                    print(f'{sid}: {res["new"]} new, {res["amended"]} amended')
                except Exception as e:  # noqa: BLE001 — reported; the summary says publications were not checked
                    print(f'{sid}: not checked — {str(e)[:200]}')
    from pathlib import Path
    folder = svc.db.get_setting('fatf_ratings_folder', None) or str(Path.home() / 'Downloads')
    for r in fatf.ratings.scan_folder(folder, actor='scheduled-task'):
        print(f'FATF ratings file {r["file"]}: {r["status"]}' + (f' — {r["message"]}' if r.get('message') else ''))
    text = fatf.summary_text()
    path = out_dir / f'FATF_summary_{fatf.today().isoformat()}.txt'
    path.write_text(text + '\n', encoding='utf-8')
    print(text)
    print(f'\nSaved: {path}')
    return code


if __name__ == '__main__':
    sys.exit(main())
