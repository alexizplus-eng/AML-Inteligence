"""FATF Monitoring (2.1): parsing of the official statements, change detection, scores, daily summary, API and roles.

The pages below are test fixtures shaped like the FATF statements; they contain public jurisdiction names only and no
customer data.
"""
from datetime import date

import pytest
from fastapi.testclient import TestClient

from aml_intel import fatf as F
from aml_intel.api.app import create_app
from aml_intel.news.service import NewsService
from aml_intel.services import Services

TOPIC = F.TOPIC_URL
BASE = 'https://www.fatf-gafi.org/en/publications/High-risk-and-other-monitored-jurisdictions/'


def topic_html(period):
    return (f'<html><body><nav><a href="/en/countries.html">Countries</a> Iran Kenya</nav><main><h1>High-risk and other monitored jurisdictions</h1>'
            f'<a href="{BASE}increased-monitoring-{period}.html">Jurisdictions under Increased Monitoring</a>'
            f'<a href="/en/publications/High-risk-and-other-monitored-jurisdictions/call-for-action-{period}.html">Call for action</a>'
            f'<a href="{BASE}increased-monitoring-june-2020.html">Older</a></main><footer>Kenya</footer></body></html>')


def grey_html(day, listed, removed):
    body = ''.join(f'<h3>{c}</h3><p>{c} has made progress on its action plan, including on items that involve '
                   f'Iran-related exposure.</p>' for c in listed)
    rem = ''.join(f'<h4>{c}</h4><p>The FATF welcomes the significant progress made by {c}.</p>' for c in removed)
    return (f'<html><body><header>Kenya</header><main><h1>Jurisdictions under Increased Monitoring - {day}</h1><p>Paris, {day}</p>'
            f'<p>Jurisdictions under increased monitoring are actively working with the FATF.</p>{body}'
            + (f'<h2>Jurisdictions no longer subject to increased monitoring by the FATF</h2>{rem}' if removed else '')
            + '</main></body></html>')


def black_html(day, cm=('Democratic People\'s Republic of Korea (DPRK)', 'Iran'), edd=('Myanmar',)):
    return (f'<html><body><main><h1>High-Risk Jurisdictions subject to a Call for Action - {day}</h1><p>Paris, {day}</p>'
            '<p>High-risk jurisdictions have significant strategic deficiencies. For all countries identified as high-risk, the FATF calls on all members '
            'to apply enhanced due diligence, and, in the most serious cases, countries are called upon to apply counter-measures.</p>'
            '<h2>Jurisdictions subject to a FATF call on its members and other jurisdictions to apply countermeasures</h2>'
            + ''.join(f'<h3>{c}</h3><p>Statement text.</p>' for c in cm)
            + '<h2>Jurisdiction subject to a FATF call on its members and other jurisdictions to apply enhanced due diligence measures '
              'proportionate to the risks arising from the jurisdiction</h2>'
            + ''.join(f'<h3>{c}</h3><p>Statement text.</p>' for c in edd) + '</main></body></html>')


GREY_OCT = ['Angola', 'Bolivia', 'Bosnia and Herzegovina', 'Cameroon', 'Haiti', 'Iraq', 'Kenya', 'Kuwait', 'Lao PDR', 'Lebanon', 'Nepal',
            'Papua New Guinea', 'South Sudan', 'Syria', 'Venezuela', 'Vietnam', 'Virgin Islands (UK)', 'Yemen']
REMOVED_OCT = ['Bulgaria', "Côte d'Ivoire", 'Democratic Republic of the Congo', 'Monaco']


class Web:
    def __init__(self):
        self.set('october-2026', '30 October 2026', GREY_OCT, REMOVED_OCT)
        self.fail = False
        self.calls = []

    def set(self, period, day, grey, removed, black=None):
        self.pages = {TOPIC: topic_html(period), BASE + f'increased-monitoring-{period}.html': grey_html(day, grey, removed),
                      BASE + f'call-for-action-{period}.html': black or black_html(day)}

    def __call__(self, url, hosts, accept='text/html', **kw):
        self.calls.append(url)
        assert 'www.fatf-gafi.org' in hosts
        if self.fail:
            raise OSError('Network error: simulated')
        if url not in self.pages:
            raise OSError(f'HTTP 404 from {url}')
        return self.pages[url], url


@pytest.fixture
def mon(tmp_path):
    svc = Services(tmp_path)
    web = Web()
    today = {'d': date(2026, 12, 14)}
    m = F.FatfMonitor(svc.db, fetcher=web, today=lambda: today['d'])
    m.web, m.svc, m.day = web, svc, today
    return m


def test_parsers_read_official_statement_shapes():
    g = F.parse_grey(grey_html('30 October 2026', GREY_OCT, REMOVED_OCT))
    assert g['published'] == '2026-10-30'
    assert len(g['listed']) == 18 and {'LA', 'VG', 'KE', 'YE'} <= set(g['listed'])
    assert g['removed'] == ['BG', 'CI', 'CD', 'MC']
    assert 'IR' not in g['listed']            # a country named inside a paragraph is not a listing
    b = F.parse_black(black_html('30 October 2026'))
    assert b['listed'] == {'KP': 'countermeasures', 'IR': 'countermeasures', 'MM': 'enhanced due diligence'}
    links = F.statement_links(topic_html('october-2026'))
    assert links['grey']['url'].endswith('increased-monitoring-october-2026.html') and links['black']['period'] == 'October 2026'
    assert links['black']['url'].startswith('https://www.fatf-gafi.org/')


def test_first_check_sets_baseline_and_scores_every_country(mon):
    r = mon.check()
    assert r['status'] == 'ok' and r['baseline'] and r['grey'] == 18 and r['black'] == 3
    rows = {x['code']: x for x in mon.countries_view()}
    assert len(rows) >= 200
    ke, ir, mm, fr, bg = rows['KE'], rows['IR'], rows['MM'], rows['FR'], rows['BG']
    assert ke['official']['status'] == 'grey' and ke['official']['published'] == '2026-10-30'
    assert ke['official']['source_url'].endswith('increased-monitoring-october-2026.html')
    assert ke['score'] == 50 and ir['score'] == 80 and mm['score'] == 70
    # Not listed is not low risk: the band is withheld until the team factors are entered.
    assert fr['official']['status'] == 'not_listed' and fr['score'] == 20 and fr['flags']['band'] == 'Not fully assessed'
    assert 'EU list of high-risk third countries' in fr['flags']['missing']
    # Removals named in the statement are recorded with FATF's date and weighted for 12 months.
    assert bg['official']['status'] == 'removed' and bg['score'] == 30
    ch = [c for c in mon.changes() if c['code'] == 'BG']
    assert ch and ch[0]['change'] == 'removed_grey' and ch[0]['published'] == '2026-10-30' and ch[0]['checked_at'][:10] != ch[0]['published']


def test_next_plenary_additions_removals_and_score_impact(mon):
    mon.check()
    grey = [c for c in GREY_OCT if c not in ('Kenya', 'Angola')] + ['Namibia']
    mon.web.set('february-2027', '13 February 2027', grey, ['Kenya', 'Angola'],
                black=black_html('13 February 2027', cm=('Iran',), edd=('Myanmar', "Democratic People's Republic of Korea (DPRK)")))
    with mon.db.tx() as c:       # yesterday's check: allow today's
        c.execute("UPDATE fatf_checks SET started_at='2026-12-13T07:40:00+00:00'")
    r = mon.check()
    assert r['status'] == 'ok' and not r['baseline']
    ch = {c['code']: c for c in mon.changes() if c['published'] == '2027-02-13'}
    assert ch['NA']['change'] == 'added_grey' and ch['NA']['score_before'] == 20 and ch['NA']['score_after'] == 50 and ch['NA']['score_impact'] == 30
    assert ch['KE']['change'] == 'removed_grey' and ch['KE']['score_after'] == 30 and 'named' not in ch['KE']['summary']
    assert ch['KP']['change'] == 'measures_changed' and ch['KP']['score_impact'] == -10
    ke = mon.country('KE')
    assert ke['previous'] == 50 and ke['score'] == 30 and 'grey' in ke['explanation'].lower()
    assert ke['history'][0]['previous'] == 50
    s = mon.summary()
    assert s['state'] == 'updates' and len(s['listing_changes']) >= 4 and s['score_changes']
    text = mon.summary_text()
    assert 'FATF published 2027-02-13' in text and 'not FATF' in text


def test_no_updates_message_and_failed_check_is_unknown(mon):
    mon.check()
    with mon.db.tx() as c:   # move the baseline to yesterday
        c.execute("UPDATE fatf_checks SET started_at='2026-12-13T07:40:00+00:00'")
        c.execute("UPDATE fatf_changes SET checked_at='2026-12-13T07:40:00+00:00'")
        c.execute("UPDATE country_score_history SET changed_at='2026-12-13T07:40:00+00:00'")
    mon.web.fail = True
    r = mon.check()
    assert r['status'] == 'failed'
    s = mon.summary()
    assert s['state'] == 'unknown' and 'unknown' in s['message'] and 'No new FATF updates' not in s['message']
    assert mon.countries_view('grey')          # nothing was wiped by the failed check
    mon.web.fail = False
    assert mon.check()['status'] == 'ok'
    s = mon.summary()
    assert s['state'] == 'none' and s['message'].startswith('No new FATF updates found today.')


def test_unrecognised_page_updates_nothing(mon):
    mon.check()
    mon.web.pages[BASE + 'increased-monitoring-october-2026.html'] = '<html><body><p>Page moved</p></body></html>'
    r = mon.check()
    assert r['status'] == 'failed' and 'nothing was updated' in r['errors'][0]
    assert len(mon.countries_view('grey')) == 18


def test_team_factors_complete_assessment_and_explain_changes(mon):
    mon.check()
    with pytest.raises(F.FatfError):
        mon.set_factor('FR', 'team_adjustment', '5', 'NRA 2026', '2026-11-01', 'short', 'reviewer')
    with pytest.raises(F.FatfError):
        mon.set_factor('FR', 'eu_high_risk', 'no', '', '2026-11-01', None, 'reviewer')
    mon.set_factor('FR', 'eu_high_risk', 'no', 'EU Delegated Regulation 2016/1675 (consolidated)', '2026-12-01', None, 'reviewer')
    fr = mon.set_factor('FR', 'sanctions_programme', 'none', 'EU Sanctions Map', '2026-12-01', None, 'reviewer')
    assert fr['flags']['complete'] and fr['flags']['band'] == 'Lower' and fr['score'] == 20
    fr = mon.set_factor('FR', 'team_adjustment', '10', 'Internal assessment', '2026-12-10', 'Higher exposure noted in our client base review', 'reviewer')
    assert fr['score'] == 30 and fr['previous'] == 20 and 'Team adjustment' in fr['explanation']
    team = [c for c in fr['components'] if c['kind'] == 'team']
    assert all(c['source'] for c in team)
    fr = mon.remove_factor('FR', 'team_adjustment', 'reviewer')
    assert fr['score'] == 20
    # Outdated FATF verification makes every score "not fully assessed".
    mon.day['d'] = date(2027, 1, 30)
    mon.recompute()
    assert mon.country('FR')['flags']['band'] == 'Not fully assessed' and mon.country('FR')['flags']['outdated']


def test_removal_weight_expires_after_12_months(mon):
    mon.check()
    mon.day['d'] = date(2027, 11, 5)
    mon.recompute()
    bg = mon.country('BG')
    assert bg['score'] == 20 and bg['previous'] == 30 and 'more than 12 months' in bg['explanation']


def test_api_roles_and_methodology(tmp_path):
    web = Web()
    app = create_app(tmp_path, token='T', fetch_logo=False, news_fetcher=web)
    c = TestClient(app, headers={'X-AML-Token': 'T'})
    m = c.get('/api/fatf/methodology').json()
    assert 'not issued' in m['not_fatf'] and m['version'] == F.METHODOLOGY_VERSION
    ov = c.get('/api/fatf/overview').json()
    assert ov['last_success'] is None and ov['outdated'] and ov['today']['state'] == 'unknown'
    r = app.state.fatf.check()
    assert r['status'] == 'ok'
    grey = c.get('/api/fatf/countries?listing=grey').json()
    assert len(grey) == 18 and all(g['official']['last_verified'] for g in grey)
    assert c.get('/api/fatf/countries/IR').json()['official']['measures'] == 'countermeasures'
    assert c.put('/api/fatf/countries/FR/factors', json=dict(factor='sanctions_programme', value='none', source='EU Sanctions Map',
                                                             as_of='2026-12-01')).status_code == 200
    assert c.get('/api/fatf/summary?day=bad').status_code == 400
    assert 'FATF daily summary' in c.get('/api/fatf/summary').json()['text']
    from aml_intel.webauth import required_role
    assert required_role('PUT', '/api/fatf/countries/FR/factors') == 'Reviewer'
    assert required_role('DELETE', '/api/fatf/countries/FR/factors/team_adjustment') == 'Reviewer'
    assert required_role('POST', '/api/fatf/check') == 'Analyst'
    audit = app.state.svc.db.query("SELECT detail FROM audit WHERE action LIKE 'fatf.%'")
    assert audit and all('Kenya' not in a['detail'] for a in audit)


def test_fatf_publication_channels_registered(tmp_path):
    from aml_intel.news import catalogue
    svc = Services(tmp_path)
    n = NewsService(svc.db, tmp_path, fetcher=Web())
    assert {'fatf_publications', 'fatf_jurisdictions'} <= set(catalogue.SOURCES)
    assert catalogue.SOURCES['fatf_publications']['default_interval'] == 1440
    assert any(a['key'] == 'fatf' for a in n.overview().get('authorities', [])) or 'fatf' in str(n.overview())


def saved(html, url):
    """A page as the browser saves it ("Webpage, HTML only"), with the address it came from."""
    return f'<!-- saved from url=({len(url)}){url} -->\n{html}'.encode()


def test_browser_check_everywhere_is_reported_plainly_and_retried_tomorrow(mon):
    from aml_intel.news.fetch import BrowserCheck

    def blocked(url, hosts, accept='text/html', **kw):
        raise BrowserCheck('The website answered /en/topics/… with an anti-bot browser check')
    mon.fetcher = blocked
    r = mon.check()
    assert r['status'] == 'failed' and r['blocked'] and 'not bypassed' in r['errors'][0] and 'FinCEN' in r['errors'][0]
    assert not mon.countries_view('grey')                                     # the starting point is not used when FinCEN cannot be read
    assert not mon.due()                                                       # no retry every 2 hours against a browser check
    with mon.db.tx() as c:
        c.execute("UPDATE fatf_checks SET started_at='2026-12-13T07:00:00+00:00'")
    assert mon.due()


def test_import_saved_statements(mon):
    g_url = BASE + 'increased-monitoring-october-2026.html'
    b_url = BASE + 'call-for-action-october-2026.html'
    grey = saved(grey_html('30 October 2026', GREY_OCT, REMOVED_OCT), g_url)
    # A related-links box naming the other statement must not confuse which statement this is.
    black = saved(black_html('30 October 2026').replace('<main>', '<main><aside><a href="x">Jurisdictions under Increased Monitoring</a></aside>'), b_url)
    r = mon.import_saved([('grey.html', grey)], actor='analyst1')
    assert r['status'] == 'partial' and r['grey'] == 18 and any('black list' in n for n in r['notes'])
    assert mon.summary()['state'] == 'unknown' and 'only partly confirmed' in mon.summary()['message']
    r = mon.import_saved([('black.html', black), ('grey.html', grey)], actor='analyst1')
    assert r['status'] == 'ok' and r['black'] == 3
    ke = mon.country('KE')
    assert ke['official']['status'] == 'grey' and ke['official']['source_url'] == g_url and ke['score'] == 50
    assert mon.country('IR')['official']['measures'] == 'countermeasures'
    st = mon.db.one("SELECT verified_how FROM fatf_status WHERE code='KE'")
    assert 'imported by analyst1' in st['verified_how']
    assert mon.overview()['outdated'] is False
    audit = mon.db.query("SELECT detail FROM audit WHERE action='fatf.import'")
    assert len(audit) == 2 and all('Kenya' not in a['detail'] for a in audit)


def test_import_refuses_other_sites_wrong_pages_and_older_statements(mon):
    with pytest.raises(F.FatfError, match='not from www.fatf-gafi.org'):
        mon.import_saved([('x.html', saved(grey_html('30 October 2026', GREY_OCT, []), 'https://example.com/fatf.html'))])
    with pytest.raises(F.FatfError, match='not one of the two FATF statements'):
        mon.import_saved([('x.html', saved('<html><body><h1>FATF news</h1><p>Angola</p></body></html>', 'https://www.fatf-gafi.org/en/news.html'))])
    with pytest.raises(F.FatfError, match='not a supported file type'):
        mon.import_saved([('x.docx', b'PK\x03\x04')])
    mon.import_saved([('g.html', saved(grey_html('30 October 2026', GREY_OCT, []), BASE + 'increased-monitoring-october-2026.html'))])
    with pytest.raises(F.FatfError, match='older than the one already recorded'):
        mon.import_saved([('g.html', saved(grey_html('19 June 2026', GREY_OCT, []), BASE + 'increased-monitoring-june-2026.html'))])


def test_import_statement_pdf(mon):
    import sys
    sys.path.insert(0, __file__.rsplit('/', 1)[0])
    from helpers import make_pdf
    pdf = make_pdf([['High-Risk Jurisdictions subject to a Call for Action - 30 October 2026', 'Paris, 30 October 2026',
                     'Jurisdictions subject to a FATF call on its members and other jurisdictions to apply countermeasures',
                     "Democratic People's Republic of Korea (DPRK)", 'Text about the action plan of the jurisdiction.', 'Iran',
                     'Jurisdiction subject to a FATF call on its members and other jurisdictions to apply enhanced due diligence measures',
                     'Myanmar', 'Source: www.fatf-gafi.org']])
    r = mon.import_saved([('call-for-action.pdf', pdf)])
    assert r['status'] == 'partial' and r['black'] == 3
    mm = mon.country('MM')
    assert mm['official']['measures'] == 'enhanced due diligence' and mm['official']['published'] == '2026-10-30'
    assert mm['official']['source_url'].endswith('call-for-action-october-2026.html')


def test_import_api(tmp_path):
    app = create_app(tmp_path, token='T', fetch_logo=False, news_fetcher=Web())
    c = TestClient(app, headers={'X-AML-Token': 'T'})
    g = saved(grey_html('30 October 2026', GREY_OCT, REMOVED_OCT), BASE + 'increased-monitoring-october-2026.html')
    b = saved(black_html('30 October 2026'), BASE + 'call-for-action-october-2026.html')
    r = c.post('/api/fatf/import', files=[('files', ('g.html', g, 'text/html')), ('files', ('b.html', b, 'text/html'))])
    assert r.status_code == 200 and r.json()['status'] == 'ok'
    assert len(c.get('/api/fatf/countries?listing=grey').json()) == 18
    bad = c.post('/api/fatf/import', files=[('files', ('n.html', b'<html><h1>Other</h1></html>', 'text/html'))])
    assert bad.status_code == 400
    pub = ('<html><head><link rel="canonical" href="https://www.fatf-gafi.org/en/publications/Fatfrecommendations/guidance-x.html"></head>'
           '<body><h1>Guidance on payment transparency</h1><p>Paris, 20 November 2026</p><p>Text.</p></body></html>').encode()
    r = c.post('/api/fatf/publications/import', files={'file': ('pub.html', pub, 'text/html')})
    assert r.status_code == 200, r.text
    assert any('payment transparency' in p['title'] for p in c.get('/api/fatf/publications').json())


# ---------------------------------------------------------------- FinCEN route (fatf-gafi.org blocked)
FINCEN = 'https://www.fincen.gov/news/news-releases'


def fincen_release(day_text, added=None, removed=None, black="Iran, the Democratic People's Republic of Korea (DPRK), and Burma"):
    bits = []
    if added:
        bits.append(f'<li>On {day_text}, the FATF added {added} to its list of Jurisdictions Under Increased Monitoring.</li>')
    if removed:
        bits.append(f'<li>On {day_text}, the FATF removed {removed} from its list of Jurisdictions Under Increased Monitoring.</li>')
    return ('<html><body><main><h1>Financial Action Task Force Identifies Jurisdictions with Anti-Money Laundering, Combating the Financing of '
            'Terrorism, and Counter-Proliferation Deficiencies</h1><ul>' + ''.join(bits) +
            f"<li>The FATF's list of High-Risk Jurisdictions Subject to a Call for Action remains the same, with {black} subject to calls for action. "
            'The FATF continues to call on jurisdictions to apply effective countermeasures on Iran. The FATF also continues to call on jurisdictions '
            'to impose effective countermeasures on the DPRK. Burma remains subject to the application of enhanced due diligence, but not countermeasures.</li>'
            '</ul></main></body></html>')


class BlockedFatf(Web):
    """fatf-gafi.org answers with a browser check; FinCEN answers normally."""
    def __init__(self):
        super().__init__()
        self.fincen = {FINCEN: '<html><body><main><a href="/news/news-releases/fincen-other-news">Other</a>'
                               '<a href="/news/news-releases/financial-action-task-force-identifies-jurisdictions-anti-money-laundering-6">FATF</a>'
                               '<a href="/news/news-releases/financial-action-task-force-identifies-jurisdictions-anti-money-laundering-5">FATF</a></main></body></html>',
                       FINCEN + '/financial-action-task-force-identifies-jurisdictions-anti-money-laundering-6':
                           fincen_release('October 30, 2026', removed="Bulgaria, Cote d'Ivoire, Democratic Republic of the Congo, and Monaco"),
                       FINCEN + '/financial-action-task-force-identifies-jurisdictions-anti-money-laundering-5':
                           fincen_release('June 19, 2026', added='Bosnia and Herzegovina and Iraq', removed='Algeria and Namibia')}

    def __call__(self, url, hosts, accept='text/html', **kw):
        from aml_intel.news.fetch import BrowserCheck
        self.calls.append(url)
        if 'fatf-gafi.org' in url:
            raise BrowserCheck('anti-bot browser check')
        assert hosts == F.FINCEN_HOSTS
        if url not in self.fincen:
            raise OSError('HTTP 404')
        return self.fincen[url], url


def test_parse_fincen_release():
    r = F.parse_fincen(fincen_release('February 13, 2026', added='Kuwait and Papua New Guinea'))
    assert r['date'] == '2026-02-13' and r['added'] == ['KW', 'PG'] and r['removed'] == [] and r['grey_stated']
    assert r['black'] == {'IR': 'countermeasures', 'KP': 'countermeasures', 'MM': 'enhanced due diligence'}
    with pytest.raises(F.FatfError, match='not recognised'):
        F.parse_fincen(fincen_release('February 13, 2026', added='Atlantis'))
    with pytest.raises(F.FatfError, match='decision date'):
        F.parse_fincen('<p>FATF Jurisdictions Under Increased Monitoring update</p>')


def test_blocked_fatf_uses_fincen_automatically(tmp_path):
    svc = Services(tmp_path)
    web = BlockedFatf()
    mon = F.FatfMonitor(svc.db, fetcher=web, today=lambda: date(2026, 12, 14))
    r = mon.check()
    assert r['status'] == 'ok' and r['method'] == 'fincen' and r['blocked'] and r['baseline']
    assert r['grey'] == 18 and r['black'] == 3
    ke = mon.country('KE')
    assert ke['official']['status'] == 'grey' and 'starting point' in ke['official']['verified_how'] and ke['score'] == 50
    assert mon.country('MM')['official']['measures'] == 'enhanced due diligence'
    assert mon.overview()['outdated'] is False and mon.overview()['last_success']['detail']['method'] == 'fincen'
    # Next plenary: FinCEN reports an addition and a removal; the lists update automatically, with FATF's date and FinCEN as source.
    url7 = FINCEN + '/financial-action-task-force-identifies-jurisdictions-anti-money-laundering-7'
    web.fincen[FINCEN] = web.fincen[FINCEN].replace('<main>', '<main><a href="/news/news-releases/financial-action-task-force-identifies-jurisdictions-anti-money-laundering-7">New</a>')
    web.fincen[url7] = fincen_release('February 12, 2027', added='Namibia', removed='Kenya',
                                      black="Iran, the Democratic People's Republic of Korea (DPRK), and Burma")
    with svc.db.tx() as c:
        c.execute("UPDATE fatf_checks SET started_at='2026-12-13T07:40:00+00:00'")
    r = mon.check()
    assert r['status'] == 'ok' and r['changes'] == 2
    ch = {c['code']: c for c in mon.changes() if c['published'] == '2027-02-12'}
    assert ch['NA']['change'] == 'added_grey' and ch['NA']['source_url'] == url7 and ch['NA']['score_impact'] == 30
    assert ch['KE']['change'] == 'removed_grey'
    assert 'reported by FinCEN' in mon.country('NA')['official']['verified_how']
    # A later run with no new FinCEN release confirms the lists without inventing changes.
    with svc.db.tx() as c:
        c.execute("UPDATE fatf_checks SET started_at='2026-12-13T07:40:00+00:00'")
    r = mon.check()
    assert r['status'] == 'ok' and r['changes'] == 0


def test_statement_staleness_flag(tmp_path):
    svc = Services(tmp_path)
    today = {'d': date(2026, 12, 14)}
    mon = F.FatfMonitor(svc.db, fetcher=BlockedFatf(), today=lambda: today['d'])
    mon.check()
    assert mon.overview()['statement_stale'] is False
    today['d'] = date(2027, 4, 1)
    assert mon.overview()['statement_stale'] is True
