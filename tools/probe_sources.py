"""Source probe — records how each official regulator website answers, so the news connectors can be checked.

Run with PROBE_SOURCES.bat. It reads public pages only, identifies itself honestly, waits between requests, and
obeys each site's robots.txt (pages a site disallows are NOT fetched; that is recorded). Nothing about your customers
or cases is read or sent. Results go to diagnostics/sources/ next to this project.
"""
import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urljoin, urlsplit
from urllib.request import Request, urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
from aml_intel.news.fetch import RobotsRules          # noqa: E402 — same RFC 9309 rules as the application
from aml_intel.news.registers import ESMA_QUERIES     # noqa: E402

UA = 'AML-Intelligence/1.6 (internal compliance news monitor; source probe)'
OUT = Path(__file__).resolve().parents[1] / 'diagnostics' / 'sources'
DELAY = 1.2
KEYWORDS = re.compile(r'announce|circular|consult|decision|warning|sanction|enforce|withdraw|revoc|suspen|directive|guidance|guideline|'
                      r'policy|press|news|notice|alert|regulat|licen|communiq|update', re.I)

SITES = {
    'ofac': ('https://ofac.treasury.gov', ['/recent-actions', '/recent-actions?page=1']),
    'federal_register': ('https://www.federalregister.gov', ['/api/v1/documents.json?conditions[agencies][]=foreign-assets-control-office&per_page=2']),
    'cysec': ('https://www.cysec.gov.cy', ['/en-GB/home/', '/en-GB/public-info/announcements/', '/en-GB/investor-protection/warnings/cysec/',
                                          '/en-GB/public-info/warnings/cysec/', '/en-GB/public-info/decisions/', '/en-GB/public-info/consultation-papers/',
                                          '/en-GB/legislation/circulars/']),
    'bvi_fsc': ('https://www.bvifsc.vg', ['/', '/news/press-releases', '/news/latest-news', '/public-statements-2', '/library/alerts/enforcement-actions',
                                         '/news/consultative-documents', '/library/guidance', '/news/industry-updates', '/rss.xml']),
    'fsc_belize': ('https://www.belizefsc.org.bz', ['/', '/feed/', '/wp-json/wp/v2/categories?per_page=100', '/wp-json/wp/v2/posts?per_page=5']),
    'fsc_mauritius': ('https://www.fscmauritius.org', ['/en', '/media-corner/communiques-press-releases/', '/regulatory-framework/circulars/',
                                                      '/media-corner/consultation/', '/enforcement/enforcement-actions/', '/enforcement/investor-alerts/',
                                                      '/licensing-supervision/revokedsuspended-licences/', '/licensing-supervision/surrendered-licences/',
                                                      '/regulatory-framework/codes-and-guidelines/', '/feed/']),
    'fsa_seychelles': ('https://fsaseychelles.sc', ['/', '/news', '/media-corner/press-releases', '/media-corner/regulatory-updates',
                                                    '/media-corner/regulatory-updates?format=feed&type=rss', '/enforcement/regulatory-enforcements',
                                                    '/enforcement/disciplinary-actions', '/media-corner/white-papers-and-industry-comments/industry-consultation',
                                                    '/legal-framework/guidelines', '/legal-framework/circulars']),
    'cma_kenya': ('https://www.cma.or.ke', ['/', '/feed/', '/public-notice/', '/enforcement-of-securities-law/', '/draft-regulations/',
                                           '/regulatory-framework/', '/wp-json/wp/v2/types', '/wp-json/wp/v2/posts?per_page=5']),
    'fsca': ('https://www.fsca.co.za', ['/', '/Latest-News/', '/Enforcement-Actions', '/Document-For-Consultation', '/Supervisory-Information']),
    # 1.6.0 — aggregated official sources (I-SCAN: sitemap + the 3 newest warning pages are added automatically)
    'iosco_iscan': ('https://www.iosco.org', ['/i-scan/sitemap.cfm']),
    'esma': ('https://registers.esma.europa.eu', ['/solr/esma_registers_' + core + '/select?' + urlencode(dict(q, rows='20', wt='json'))
                                                  for core, qs in ESMA_QUERIES.items() for q in qs]),
}


def fetch(url, timeout=30, limit=6_000_000):
    req = Request(url, headers={'User-Agent': UA, 'Accept': 'text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.5'})
    t = time.time()
    try:
        with urlopen(req, timeout=timeout) as r:
            body = r.read(limit)
            return dict(status=r.status, final_url=r.geturl(), content_type=r.headers.get('Content-Type', ''), bytes=len(body),
                        seconds=round(time.time() - t, 1)), body
    except HTTPError as e:
        return dict(status=e.code, error=f'HTTP {e.code}', seconds=round(time.time() - t, 1)), e.read(200_000) if e.fp else b''
    except (URLError, OSError) as e:
        return dict(status=None, error=str(getattr(e, 'reason', e))[:200], seconds=round(time.time() - t, 1)), b''


def slug(path):
    s = re.sub(r'[^A-Za-z0-9]+', '_', path.strip('/')) or 'home'
    return s[:80]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = dict(started=datetime.now(timezone.utc).isoformat(timespec='seconds'), user_agent=UA, python=sys.version.split()[0], sites={})
    for key, (base, paths) in SITES.items():
        print(f'\n== {key} ({base})')
        d = OUT / key
        d.mkdir(exist_ok=True)
        site = report['sites'][key] = dict(base=base, pages={})
        meta, body = fetch(base + '/robots.txt')
        (d / 'robots.txt').write_bytes(body)
        site['robots'] = meta
        rules = RobotsRules(body.decode('utf-8', 'replace') if meta.get('status') == 200 and 'html' not in meta.get('content_type', '') else '')
        time.sleep(DELAY)
        todo, seen = list(paths), set()
        discovered = 0
        while todo:
            p = todo.pop(0)
            url = urljoin(base, p)
            if url in seen:
                continue
            seen.add(url)
            if meta.get('status') == 200 and not rules.allows(url):
                site['pages'][url] = dict(skipped='robots.txt disallows this page for automated access')
                print(f'  - {p}: skipped (robots.txt)')
                continue
            m, body = fetch(url, limit=30_000_000 if 'sitemap' in p else 6_000_000)
            name = slug(urlsplit(url).path + ('_' + urlsplit(url).query if urlsplit(url).query else ''))
            ext = '.json' if 'json' in m.get('content_type', '') else '.xml' if 'xml' in m.get('content_type', '') and 'html' not in m.get('content_type', '') else '.html'
            (d / (name + ext)).write_bytes(body)
            m['file'] = f'{key}/{name}{ext}'
            site['pages'][url] = m
            print(f'  - {p}: {m.get("status")} {m.get("error", "")} {m.get("bytes", 0)} bytes')
            if key == 'iosco_iscan' and 'sitemap' in p and m.get('status') == 200:
                ids = sorted({int(x) for x in re.findall(rb'/i-scan/\?id=(\d+)', body)})
                kids = re.findall(rb'<loc>\s*(https://www\.iosco\.org/[^<]*sitemap[^<]*)</loc>', body)
                todo += [f'/i-scan/?id={i}' for i in ids[-3:]] + [urlsplit(k.decode()).path + ('?' + urlsplit(k.decode()).query if urlsplit(k.decode()).query else '') for k in kids[:2]]
            # From each site's home page, also follow up to 10 same-site links whose text or address suggests a publication section.
            if p in ('/', '/en', '/en-GB/home/') and m.get('status') == 200 and discovered < 10:
                html = body.decode('utf-8', 'replace')
                for href, text in re.findall(r'<a[^>]+href="([^"#]+)"[^>]*>(.*?)</a>', html, flags=re.S | re.I):
                    text = re.sub(r'<[^>]+>|\s+', ' ', text).strip()
                    full = urljoin(url, href)
                    if urlsplit(full).hostname == urlsplit(base).hostname and (KEYWORDS.search(text) or KEYWORDS.search(href)) \
                            and full not in seen and not re.search(r'\.(pdf|docx?|xlsx?|jpg|png)$', full, re.I) and discovered < 10:
                        todo.append(urlsplit(full).path + (('?' + urlsplit(full).query) if urlsplit(full).query else ''))
                        discovered += 1
            time.sleep(DELAY)
    report['finished'] = datetime.now(timezone.utc).isoformat(timespec='seconds')
    (OUT / 'probe_report.json').write_text(json.dumps(report, indent=1), encoding='utf-8')
    print(f'\nDone. Results saved in {OUT}')


if __name__ == '__main__':
    main()
