"""Verified HTTPS using native Windows certificate chain building for EU and FINMA."""
import ssl
import sys


def verified_context():
    if sys.platform == 'win32':
        try:
            import truststore
        except ImportError as exc:
            raise RuntimeError('Install truststore: python -m pip install -r requirements.txt') from exc
        return truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    return ssl.create_default_context()


eu_context = verified_context
