"""Offline regressions for the FSCA Power Pages lists and FINMA's verified RSS downloads."""
import json
import ssl
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch
from urllib.error import URLError
from urllib.parse import parse_qs, urlsplit

from aml_intel.news import catalogue, enrich, fetch, fsca
from aml_intel.news.service import NewsError, NewsService
from aml_intel.services import Services
from regulator_fixtures import fsca_rows


class RegulatorRefresh(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        db = Services(Path(tmp.name)).db
        self.addCleanup(db.conn().close)
        self.news = NewsService(db, tmp.name, sleep=lambda _: None)
        self.robots = patch.object(fetch, '_robots', {})
        self.robots.start()
        self.addCleanup(self.robots.stop)

    def test_fsca_lists_preserve_ids_and_prior_success(self):
        src = catalogue.SOURCES['za_news']
        old = enrich.parse_rows(fsca_rows(), src['url'], src['item_regex'])[0]
        record = dict(cr3ad_name=old['title'], cr3ad_newsid='a1000000-0000-0000-0000-000000000000',
                      cr3ad_publisheddate='2026-12-08T23:15:00Z', cr3ad_category='Warnings and Alerts')
        body = json.dumps({'value': [record, record, dict(record, cr3ad_newsid='../outside')]})
        url = fsca.listing_url(src)
        query = parse_qs(urlsplit(url).query)
        self.assertIn('Warnings and Alerts', query['$filter'][0])
        self.assertIn('Media Releases', query['$filter'][0])
        self.assertEqual(query['$top'], ['60'])
        self.assertEqual(fsca.parse_documents(body, src), [old])
        self.news.fetcher = MagicMock(return_value=(body, url))
        self.assertEqual(self.news.refresh('za_news')['historical'], 1)
        self.news.fetcher.assert_called_once_with(url, ['www.fsca.co.za'], accept='application/json')
        for invalid in ['<html>loading</html>', '{}', '{"value":[]}', '{"value":[{"cr3ad_name":"Bad ID"}]}']:
            self.news.fetcher.return_value = (invalid, url)
            with self.assertRaisesRegex(NewsError, 'FSCA'):
                self.news.refresh('za_news')
            self.assertEqual(self.news.freshness(self.news._src_row('za_news'))['status'], 'Failing')
            self.assertEqual(len(self.news.list_items('all')), 1)
        self.news.fetcher.return_value = (body, url)
        self.news.raw_fetcher = MagicMock(return_value=(b'<p>Example warning.</p>', 'text/html', old['url']))
        result = self.news.refresh('za_news')
        self.assertEqual((result['completed'], result['new'], result['amended']), (1, 0, 0))
        self.assertEqual(self.news.freshness(self.news._src_row('za_news'))['status'], 'Fresh')
        self.assertEqual(len(self.news.list_items('all')), 1)

    def test_news_dates_and_document_limit(self):
        src = dict(catalogue.SOURCES['za_news'], max_items=2)
        records = [dict(cr3ad_name='Example release', cr3ad_publisheddate='2026-12-08T23:15:00Z'),
                   dict(cr3ad_name='Example warning_07 December 2026', cr3ad_publisheddate=None),
                   dict(cr3ad_name='Older notice')]
        for i, record in enumerate(records):
            record['cr3ad_newsid'] = f'00000000-0000-0000-0000-{i:012d}'
        items = fsca.parse_documents(json.dumps({'value': records}), src)
        self.assertEqual([x['published'] for x in items], ['2026-12-09', '2026-12-07'])

    def test_consultation_list_uses_its_own_table_and_no_inferred_dates(self):
        src = catalogue.SOURCES['za_consultation']
        url = fsca.listing_url(src)
        self.assertEqual(urlsplit(url).path, '/_api/cr3ad_documentsofconsultationses')
        self.assertEqual(parse_qs(urlsplit(url).query)['$top'], ['150'])
        guid = 'b2000000-0000-0000-0000-000000000000'
        row = dict(cr3ad_documentsofconsultationsid=guid, cr3ad_name='Draft rules for 10 July 2027',
                   cr3ad_year='2026', cr3ad_documentno='9')
        self.news.fetcher = MagicMock(return_value=(json.dumps({'value': [row]}), url))
        self.news.refresh('za_consultation')
        item, = self.news.list_items('all')
        self.assertEqual(item['doc_type'], 'Consultation')
        self.assertIsNone(item['published'])
        self.assertEqual(item['url'], f'https://www.fsca.co.za/_api/cr3ad_documentsofconsultationses({guid})/cr3ad_document/$value')

    @patch.object(fetch, 'check')
    @patch.object(fetch, 'build_opener')
    def test_finma_verifies_robots_and_both_feeds(self, builder, check):
        def respond(req, timeout):
            response = MagicMock()
            response.__enter__.return_value = response
            response.geturl.return_value = req.full_url
            if req.full_url.endswith('/robots.txt'):
                response.headers = {'Content-Type': 'text/plain'}
                response.read.return_value = b'User-agent: *\nDisallow: /error/\nAllow: /'
            else:
                response.headers = {'Content-Type': 'application/rss+xml'}
                response.read.return_value = (b'<rss version="2.0"><channel><item><title>Example notice</title>'
                                              b'<link>https://www.finma.ch/en/news/example/</link>'
                                              b'<pubDate>Mon, 14 Dec 2026 14:59:00 +0100</pubDate></item></channel></rss>')
            return response

        builder.return_value.open.side_effect = respond
        for sid in ('finma_news', 'finma_sanctions'):
            self.assertEqual(self.news.refresh(sid)['historical'], 1)
        self.assertEqual([call.args[0].full_url for call in builder.return_value.open.call_args_list], [
            'https://www.finma.ch/robots.txt', 'https://www.finma.ch/en/rss/news/', 'https://www.finma.ch/en/rss/sanktionen/'])
        for call in builder.call_args_list:
            redirect, https = call.args
            self.assertIsInstance(redirect, fetch._Redirects)
            self.assertIsInstance(https, fetch.HTTPSHandler)
            self.assertTrue(https._context.check_hostname)
            self.assertEqual(https._context.verify_mode, ssl.CERT_REQUIRED)

    @patch.object(fetch, 'check')
    def test_tls_failure_stops_fetch_then_rechecks_publisher_rules(self, check):
        url = catalogue.SOURCES['finma_news']['url']
        denied = (b'User-agent: *\nDisallow: /en/rss/', 'text/plain', 'https://www.finma.ch/robots.txt')
        with patch.object(fetch.time, 'time', return_value=1000) as clock, patch.object(fetch, '_open') as get:
            get.side_effect = [URLError(ssl.SSLCertVerificationError('untrusted issuer')), denied]
            for _ in range(2):
                with self.assertRaisesRegex(fetch.FetchError, 'untrusted issuer'):
                    fetch.get(url, ['www.finma.ch'])
            self.assertEqual(get.call_count, 1)
            clock.return_value += fetch.ROBOTS_ERROR_TTL
            with self.assertRaises(fetch.RobotsDisallowed):
                fetch.get(url, ['www.finma.ch'])
            self.assertEqual([c.args[0] for c in get.call_args_list], [denied[2], denied[2]])
