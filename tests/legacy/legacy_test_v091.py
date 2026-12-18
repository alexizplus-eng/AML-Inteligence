import ssl
import unittest
from unittest.mock import patch, MagicMock
from aml_intel.screening.lists import tls; from aml_intel.research import open_web

class TestV091(unittest.TestCase):
    def test_default_tls_verifies(self):
        with patch.object(tls.sys,'platform','linux'):
            ctx=tls.eu_context()
        self.assertEqual(ctx.verify_mode,ssl.CERT_REQUIRED)
        self.assertTrue(ctx.check_hostname)
    def test_windows_native_tls(self):
        fake=MagicMock()
        with patch.object(tls.sys,'platform','win32'), patch.dict('sys.modules',{'truststore':fake}):
            self.assertIs(tls.eu_context(),fake.SSLContext.return_value)
        fake.SSLContext.assert_called_once_with(ssl.PROTOCOL_TLS_CLIENT)
    def test_gdelt_default_window(self):
        def fetch(base,params):
            self.assertNotIn('timespan',params)
            self.assertEqual(params['query'],'"Example Bank"')
            return {'articles':[]}
        self.assertEqual(open_web.query_source('GDELT News','Example Bank',fetch),[])
