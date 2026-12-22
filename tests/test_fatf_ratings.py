"""FATF consolidated assessment ratings: reading FATF's layout, versions, notices, folder pick-up, scores, API.

The workbooks are generated here in FATF's layout with test values (public jurisdiction names only, no customer data).
"""
import io
import os
import time
from datetime import date

import pytest
from fastapi.testclient import TestClient

from aml_intel import fatf as F
from aml_intel import fatf_ratings as R
from aml_intel.api.app import create_app
from aml_intel.services import Services


def workbook(updated, rows):
    """rows: [(name, type, 'YYYY-MM', body, [11 IO], [40 R])]"""
    from openpyxl import Workbook
    wb = Workbook()
    ws = wb.active
    ws.title = 'Ratings only'
    ws['A1'] = f'Updated {updated}'
    ws['E1'] = 'Effectiveness'
    ws.append([])
    ws.append([])
    ws.append(['Jurisdiction (click on the country name to go to the report on www.fatf-gafi.org)', 'Report \nType', 'Report \nDate',
               'Assessment body/bodies '] + R.IOS + R.RECS + ['#upgrades', '#downgrades'])
    for i, (name, typ, when, body, io_, tc) in enumerate(rows, start=5):
        ws.append([name, typ, when, body] + io_ + tc + [None, None])
        ws.cell(row=i, column=1).hyperlink = f'https://www.fatf-gafi.org/en/publications/Mutualevaluations/{name.lower()}-mer.html'
    ws.append([])
    ws.append([None, 'MER', 'Mutual Evaluation Report', None, 'HE', 'High level of effectiveness'])
    notes = wb.create_sheet('Explanatory Notes')
    notes.append(['IO1', 'Money laundering and terrorist financing risks are understood.'])
    notes.append(['R.10', 'Customer due diligence'])
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


IO_A = ['SE', 'SE', 'ME', 'ME', 'ME', 'SE', 'ME', 'ME', 'SE', 'SE', 'SE']
TC_A = ['LC'] * 40
V1 = workbook('25 September 2026', [('Austria', 'MER', '2026-04', 'FATF', IO_A, TC_A),
                                     ('Armenia', 'MER', '2026-05', 'MONEYVAL', ['ME'] * 3 + ['LE'] + ['ME'] * 7, ['LC'] * 23 + ['PC'] * 2 + ['LC'] * 15)])
TC_B = list(TC_A)
TC_B[9] = 'PC'           # R.10 downgraded LC → PC
IO_B = list(IO_A)
IO_B[2] = 'SE'           # IO3 upgraded ME → SE
V2 = workbook('10 March 2027', [('Austria', 'FUR', '2027-02', 'FATF', IO_B, TC_B),
                                 ('Armenia', 'MER', '2026-05', 'MONEYVAL', ['ME'] * 3 + ['LE'] + ['ME'] * 7, ['LC'] * 23 + ['PC'] * 2 + ['LC'] * 15),
                                 ('Canada', 'MER', '2026-09', 'FATF', IO_A, TC_A)])


@pytest.fixture
def mon(tmp_path):
    svc = Services(tmp_path)
    return F.FatfMonitor(svc.db, fetcher=lambda *a, **k: (_ for _ in ()).throw(OSError('offline')), today=lambda: date(2026, 12, 14))


def test_parse_fatf_layout():
    d = R.parse(V1)
    assert d['updated'] == '2026-09-25' and [j['code'] for j in d['jurisdictions']] == ['AT', 'AM']
    a = d['jurisdictions'][0]
    assert a['report_type'] == 'MER' and a['report_date'] == '2026-04' and a['effectiveness']['IO3'] == 'ME' and a['technical']['R.40'] == 'LC'
    assert a['link'].startswith('https://www.fatf-gafi.org/') and d['labels']['R.10'] == 'Customer due diligence'
    assert R.weakness(a) == round(100 * (0.6 * (sum(R.EFF_POINTS[x] for x in IO_A) / 11) / 3 + 0.4 * 1 / 3))
    with pytest.raises(R.RatingsError, match='not an Excel'):
        R.parse(b'%PDF-1.7 ...', 'x.pdf')
    from openpyxl import Workbook
    wb = Workbook(); wb.active.append(['Name', 'Value']); buf = io.BytesIO(); wb.save(buf)
    with pytest.raises(R.RatingsError, match='does not look like'):
        R.parse(buf.getvalue())


def test_versions_notices_and_scores(mon):
    r = mon.ratings.import_bytes(V1, 'consolidated-assessment-ratings-2022-methodology.xlsx')
    assert r['status'] == 'imported'
    v = r['version']
    first = {n['country']: n for n in v['notices']}
    assert first['Armenia']['importance'] == 'high' and 'IO4' in first['Armenia']['detail'] and 'R.24' in first['Armenia']['detail']
    at = mon.country('AT')
    me = [c for c in at['components'] if c['key'] == 'mutual_evaluation'][0]
    assert me['points'] == round(R.weakness(R.parse(V1)['jurisdictions'][0]) / 5) and me['kind'] == 'official' and at['ratings']['report_type'] == 'MER'
    # Same bytes again → nothing new.
    assert mon.ratings.import_bytes(V1, 'again.xlsx')['status'] == 'unchanged'
    # FATF's next version: Austria re-rated (FUR), Canada added.
    v2 = mon.ratings.import_bytes(V2, 'consolidated-assessment-ratings-2022-methodology (1).xlsx')['version']
    n = {x['country']: x for x in v2['notices']}
    assert set(n) == {'Austria', 'Canada'}                                 # Armenia unchanged → no notice
    aus = n['Austria']
    assert aus['importance'] == 'high' and aus['kind'] == 'changed'       # R.10 is a key recommendation
    dirs = {c['item']: c['direction'] for c in aus['changes']}
    assert dirs == {'R.10': 'downgrade', 'IO3': 'upgrade'} and 'New report: FUR of 2027-02' in aus['detail']
    assert n['Canada']['kind'] == 'new'
    row = [j for j in v2['jurisdictions'] if j['name'] == 'Austria'][0]
    assert row['index_previous'] is not None
    assert mon.country('CA')['ratings']['report_date'] == '2026-09'
    # An older FATF version never replaces a newer one.
    with pytest.raises(R.RatingsError, match='older than'):
        mon.ratings.import_bytes(workbook('1 January 2026', [('Austria', 'MER', '2026-04', 'FATF', IO_A, TC_A)]), 'old.xlsx')
    s = mon.summary()
    assert s['state'] == 'unknown'  # A ratings import alone cannot verify the lists.
    assert len(s['ratings']) == 2 and all(r['imported_at'].startswith(s['day']) for r in s['ratings'])
    assert not mon.summary('2026-12-15')['ratings']
    assert '[HIGH] Austria' in mon.summary_text()
    audit = mon.db.query("SELECT detail FROM audit WHERE action='fatf.ratings_import'")
    assert len(audit) == 2


def test_folder_pickup(mon, tmp_path):
    folder = tmp_path / 'Downloads'
    folder.mkdir()
    (folder / 'holiday.xlsx').write_bytes(V1)                               # other files are ignored
    assert mon.ratings.scan_folder(folder) == []
    (folder / 'consolidated-assessment-ratings-2022-methodology.xlsx').write_bytes(V1)
    assert mon.ratings.scan_folder(folder) == [dict(file='consolidated-assessment-ratings-2022-methodology.xlsx', status='imported')]
    assert mon.ratings.scan_folder(folder) == []                            # not read again until the file changes
    p = folder / 'consolidated-assessment-ratings-2022-methodology (1).xlsx'
    p.write_bytes(b'PK\x03\x04 broken')
    r = mon.ratings.scan_folder(folder)
    assert r[0]['status'] == 'refused'
    p.write_bytes(V2)
    os.utime(p, (time.time() + 5, time.time() + 5))
    assert mon.ratings.scan_folder(folder)[0]['status'] == 'imported'
    assert mon.ratings.view()['fatf_updated'] == '2027-03-10'


def test_ratings_api_and_roles(tmp_path):
    app = create_app(tmp_path, token='T', fetch_logo=False, news_fetcher=lambda *a, **k: (_ for _ in ()).throw(OSError('offline')))
    c = TestClient(app, headers={'X-AML-Token': 'T'})
    d = c.get('/api/fatf/ratings').json()
    assert d['current'] is None and d['folder'].endswith('Downloads')
    r = c.post('/api/fatf/ratings/import', files={'file': ('consolidated-assessment-ratings-2022-methodology.xlsx', V1,
                                                            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')})
    assert r.status_code == 200 and r.json()['status'] == 'imported'
    assert c.post('/api/fatf/ratings/import', files={'file': ('x.xlsx', b'nope', 'text/plain')}).status_code == 400
    d = c.get('/api/fatf/ratings').json()
    assert len(d['current']['jurisdictions']) == 2 and d['current']['method']['title'].startswith('Mutual evaluation weakness index')
    assert c.put('/api/fatf/ratings/folder', json=dict(folder=str(tmp_path / 'missing'))).status_code == 400
    assert c.put('/api/fatf/ratings/folder', json=dict(folder=str(tmp_path))).json()['folder'] == str(tmp_path)
    assert c.post('/api/fatf/ratings/scan').status_code == 200
    from aml_intel.webauth import required_role
    assert required_role('PUT', '/api/fatf/ratings/folder') == 'Admin' and required_role('POST', '/api/fatf/ratings/import') == 'Analyst'
