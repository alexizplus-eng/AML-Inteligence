"""At-rest encryption for sensitive records and documents.

A random Fernet (AES-128-CBC + HMAC-SHA256) data key protects customer profiles, extracted report text,
candidate data, findings, notes, API keys and stored PDF files.

Key protection:
* Windows: the data key is wrapped with DPAPI (CryptProtectData, current-user scope) — only the same
  Windows user account can unwrap it.
* Other platforms (development): the key file is stored with owner-only permissions. This is weaker and
  is reported as such in the Security page.

Limitations: anyone who can run code as the same Windows user can decrypt the data. This is not a
substitute for full-disk encryption, endpoint security or an enterprise key-management service.
"""
import base64
import ctypes
import json
import os
import sys
import threading
from pathlib import Path

from cryptography.fernet import Fernet, InvalidToken

_lock = threading.Lock()
_fernet = None
_method = None
_audit_key = None   # derived once from the data key; never read from library internals


class _Blob(ctypes.Structure):
    _fields_ = [('cbData', ctypes.c_uint32), ('pbData', ctypes.POINTER(ctypes.c_char))]


def _dpapi(data: bytes, protect: bool) -> bytes:  # pragma: no cover - Windows only
    crypt32 = ctypes.windll.crypt32
    kernel32 = ctypes.windll.kernel32
    buf = ctypes.create_string_buffer(data, len(data))
    blob_in = _Blob(len(data), ctypes.cast(buf, ctypes.POINTER(ctypes.c_char)))
    blob_out = _Blob()
    fn = crypt32.CryptProtectData if protect else crypt32.CryptUnprotectData
    ok = fn(ctypes.byref(blob_in), None, None, None, None, 0x01, ctypes.byref(blob_out))  # UI_FORBIDDEN
    if not ok:
        raise OSError('Windows DPAPI operation failed')
    try:
        return ctypes.string_at(blob_out.pbData, blob_out.cbData)
    finally:
        kernel32.LocalFree(blob_out.pbData)


def init(data_dir: Path):
    global _fernet, _method, _audit_key
    with _lock:
        path = Path(data_dir) / 'keystore.json'
        ext = os.environ.get('AML_DATA_KEY_FILE')
        if ext:                       # server: the key lives in a secret file outside the data volume
            import hashlib
            key = Path(ext).read_bytes().strip()
            Fernet(key)               # raises if the file is not a valid key
            fp = hashlib.sha256(key).hexdigest()[:16]
            if path.exists():
                meta = json.loads(path.read_text())
                if meta.get('method') != 'external':
                    raise RuntimeError('This data folder was created with its own key; it cannot be opened with AML_DATA_KEY_FILE.')
                if meta.get('fingerprint') != fp:
                    raise RuntimeError('AML_DATA_KEY_FILE does not match the key this data folder was created with.')
            else:
                tmp = path.with_suffix('.tmp')
                tmp.write_text(json.dumps({'method': 'external', 'fingerprint': fp, 'version': 1}))
                tmp.replace(path)
            _method = 'external'
            _fernet = Fernet(key)
            _audit_key = _derive_audit_key(key)
            return
        if path.exists():
            meta = json.loads(path.read_text())
            raw = base64.b64decode(meta['key'])
            if meta['method'] == 'dpapi':
                if sys.platform != 'win32':
                    raise RuntimeError('This data folder was protected with Windows DPAPI and can only be opened on Windows by the same user.')
                key = _dpapi(raw, False)
            else:
                key = raw
            _method = meta['method']
        else:
            key = Fernet.generate_key()
            if sys.platform == 'win32':
                stored, _method = _dpapi(key, True), 'dpapi'
            else:
                stored, _method = key, 'file'
            tmp = path.with_suffix('.tmp')
            tmp.write_text(json.dumps({'method': _method, 'key': base64.b64encode(stored).decode(), 'version': 1}))
            try:
                os.chmod(tmp, 0o600)
            except OSError:
                pass
            tmp.replace(path)
        _fernet = Fernet(key)
        _audit_key = _derive_audit_key(key)


def _derive_audit_key(fernet_key: bytes) -> bytes:
    """HMAC key for the audit chain. A Fernet key is base64 of 32 bytes: 16-byte signing key + 16-byte encryption key.
    Deriving from the signing half keeps every existing audit chain valid (same value as before) without relying on
    private attributes of the cryptography library, which changed in cryptography 51."""
    import hashlib
    raw = base64.urlsafe_b64decode(fernet_key)
    if len(raw) != 32:
        raise ValueError('Invalid data key')
    return hashlib.sha256(b'aml-intel-audit-v1' + raw[:16]).digest()


def method() -> str:
    return {'dpapi': 'Windows DPAPI (current user)', 'file': 'Owner-only key file (development platforms — weaker)',
            'external': 'Server secret key file (AML_DATA_KEY_FILE), kept outside the data volume'}.get(_method, 'Not initialised')


def encrypt(data: bytes) -> bytes:
    return _fernet.encrypt(data)


def decrypt(token: bytes) -> bytes:
    try:
        return _fernet.decrypt(token)
    except InvalidToken as exc:
        raise ValueError('Encrypted record could not be decrypted (wrong key or tampered data).') from exc


def encrypt_json(obj) -> bytes:
    return encrypt(json.dumps(obj, ensure_ascii=False, default=str).encode('utf-8'))


def decrypt_json(token):
    if token is None:
        return None
    return json.loads(decrypt(token).decode('utf-8'))


def mac(data: bytes) -> str:
    """Keyed MAC used for the tamper-evident audit chain (key derived from the data key)."""
    import hashlib
    import hmac
    if _audit_key is None:
        raise RuntimeError('Encryption has not been initialised')
    return hmac.new(_audit_key, data, hashlib.sha256).hexdigest()
