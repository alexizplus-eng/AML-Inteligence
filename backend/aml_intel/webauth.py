"""User accounts, sign-in, MFA and sessions for the web version (AML_MODE=web).

* Passwords: scrypt (n=2^14, r=8, p=1, 16-byte salt) — stored only as a hash.
* MFA: time-based one-time codes (RFC 6238, 6 digits, 30 s) from any authenticator app; the secret is encrypted at rest and a
  code can be used only once.
* Lockout: 5 failed sign-ins lock the account for 15 minutes.
* Sessions: random 256-bit token in an HttpOnly, SameSite=Strict cookie (Secure over HTTPS); only its SHA-256 is stored.
  Idle timeout (default 30 min) and absolute lifetime (default 12 h). Every state-changing request needs the session's
  CSRF token in the X-AML-CSRF header.
* Roles: Analyst < Reviewer < Admin.
"""
import base64
import hashlib
import hmac
import os
import re
import secrets
import struct
import time
from datetime import datetime, timedelta, timezone
from urllib.parse import quote

from .security import crypto
from .storage.db import now

ROLES = ('Analyst', 'Reviewer', 'Admin')
RANK = {r: i for i, r in enumerate(ROLES, 1)}
MAX_FAILURES = 5
LOCK_MINUTES = 15
MIN_PASSWORD = 12
COMMON = {'password1234', '123456789012', 'qwertyuiop12', 'administrator', 'passw0rd1234', 'letmein12345', 'welcome12345'}

# Endpoint → minimum role. First matching rule wins; anything not listed needs a signed-in Analyst.
ROLE_RULES = [
    ('Reviewer','POST',r'^/api/cases/\d+/resolution/verify$'),
    ('Admin', 'PUT', r'^/api/settings(/.*)?$'), ('Admin', 'PUT', r'^/api/ai$'), ('Admin', 'POST', r'^/api/ai/test$'),
    ('Admin', '*', r'^/api/admin/'), ('Admin', 'PUT', r'^/api/four-eyes$'), ('Admin', '*', r'^/api/supervisors$'),
    ('Admin', 'POST', r'^/api/security/'), ('Admin', 'GET', r'^/api/security$'), ('Admin', 'GET', r'^/api/diagnostics'),
    ('Admin', 'POST', r'^/api/selftest$'), ('Admin', '*', r'^/api/logo'), ('Admin', 'PUT', r'^/api/monitoring/schedule$'),
    ('Admin', 'DELETE', r'^/api/cases/\d+$'), ('Admin', 'PUT', r'^/api/news/(settings|sources/[^/]+|rules|watchlists|team|entities)$'),
    ('Admin', 'POST', r'^/api/news/rules/(reset|apply)$'), ('Admin', 'POST', r'^/api/lists/[^/]+/import$'),
    ('Reviewer', 'POST', r'^/api/cases/\d+/decisions/\d+/review$'), ('Reviewer', 'POST', r'^/api/news/items/\d+/review$'),
    ('Reviewer', 'GET', r'^/api/audit'), ('Admin', 'DELETE', r'^/api/ubo/\d+$'),
    ('Reviewer', 'PUT', r'^/api/cases/\d+/risk$'), ('Reviewer', 'POST', r'^/api/clearances/\d+/revoke$'),
    ('Admin', 'POST', r'^/api/register/import$'), ('Admin', 'DELETE', r'^/api/register$'), ('Admin', 'PUT', r'^/api/report-formats$'),
    ('Admin', 'POST', r'^/api/news/custom$'), ('Admin', 'DELETE', r'^/api/news/custom/[\w-]+$'),
    ('Admin', 'PUT', r'^/api/fatf/ratings/folder$'), ('Admin', 'POST', r'^/api/fatf/ratings/scan$'),
    ('Reviewer', 'PUT', r'^/api/fatf/countries/[A-Za-z]{2}/factors$'), ('Reviewer', 'DELETE', r'^/api/fatf/countries/[A-Za-z]{2}/factors/\w+$'),
]
DISABLED_IN_WEB = [('POST', r'^/api/shutdown$')]


class AuthError(ValueError):
    def __init__(self, message, status=401, code=None):
        super().__init__(message)
        self.status, self.code = status, code


def required_role(method, path):
    for role, m, rx in ROLE_RULES:
        if (m == '*' or m == method) and re.match(rx, path):
            return role
    return 'Analyst'


# ------------------------------------------------------------------ passwords
def hash_password(pw):
    salt = os.urandom(16)
    h = hashlib.scrypt(pw.encode(), salt=salt, n=2 ** 14, r=8, p=1, dklen=32)
    return 'scrypt$16384$8$1$' + base64.b64encode(salt).decode() + '$' + base64.b64encode(h).decode()


def verify_password(pw, stored):
    try:
        _, n, r, p, salt, h = stored.split('$')
        calc = hashlib.scrypt(pw.encode(), salt=base64.b64decode(salt), n=int(n), r=int(r), p=int(p), dklen=32)
        return hmac.compare_digest(calc, base64.b64decode(h))
    except (ValueError, TypeError):
        return False


def check_policy(pw, username=''):
    if len(pw or '') < MIN_PASSWORD:
        raise AuthError(f'Use at least {MIN_PASSWORD} characters.', 400)
    if len(pw) > 256:
        raise AuthError('Password is too long.', 400)
    if username and username.lower() in pw.lower():
        raise AuthError('The password must not contain the username.', 400)
    if pw.lower() in COMMON or len(set(pw)) < 5:
        raise AuthError('This password is too easy to guess.', 400)


# ------------------------------------------------------------------ TOTP (RFC 6238)
def new_totp_secret():
    return base64.b32encode(os.urandom(20)).decode().rstrip('=')


def _hotp(secret, counter):
    key = base64.b32decode(secret + '=' * (-len(secret) % 8), casefold=True)
    d = hmac.new(key, struct.pack('>Q', counter), hashlib.sha1).digest()
    o = d[-1] & 0x0F
    return '%06d' % ((struct.unpack('>I', d[o:o + 4])[0] & 0x7FFFFFFF) % 1_000_000)


def totp(secret, at=None):
    return _hotp(secret, int((at if at is not None else time.time()) // 30))


def totp_match(secret, code, last_counter=0, at=None, window=1):
    """The counter of the matching code (one step of clock drift allowed), or None. Codes at or below last_counter are refused."""
    code = re.sub(r'\s', '', str(code or ''))
    if not re.fullmatch(r'\d{6}', code):
        return None
    c0 = int((at if at is not None else time.time()) // 30)
    for c in range(c0 - window, c0 + window + 1):
        if c > last_counter and hmac.compare_digest(_hotp(secret, c), code):
            return c
    return None


def otpauth_uri(secret, username, issuer='AML Intelligence'):
    return f'otpauth://totp/{quote(issuer)}:{quote(username)}?secret={secret}&issuer={quote(issuer)}&algorithm=SHA1&digits=6&period=30'


def qr_svg(text):
    try:
        import io
        import segno
        buf = io.BytesIO()
        segno.make(text, error='m').save(buf, kind='svg', scale=5, border=2, xmldecl=False, svgns=True)
        return buf.getvalue().decode()
    except Exception:  # noqa: BLE001 — QR is a convenience; the secret is also shown as text
        return None


def _utc(s):
    return datetime.fromisoformat(s) if s else None


def _sid(token):
    return hashlib.sha256(token.encode()).hexdigest()


class Accounts:
    def __init__(self, db, idle_minutes=30, max_hours=12):
        self.db, self.idle, self.max_hours = db, int(idle_minutes), int(max_hours)

    # ------------------------------------------------------------ users
    def count(self):
        return self.db.one('SELECT COUNT(*) n FROM users')['n']

    def _public(self, u):
        return dict(id=u['id'], username=u['username'], display_name=u['display_name'], role=u['role'], active=bool(u['active']),
                    mfa_enabled=bool(u['mfa_enabled']), must_change_pw=bool(u['must_change_pw']), locked_until=u['locked_until'],
                    last_login=u['last_login'], last_login_ip=u['last_login_ip'], created=u['created'], created_by=u['created_by'])

    def get(self, uid):
        u = self.db.one('SELECT * FROM users WHERE id=?', (uid,))
        if not u:
            raise AuthError('User not found.', 404)
        return u

    def list_users(self):
        return [self._public(u) for u in self.db.query('SELECT * FROM users ORDER BY username')]

    def create_user(self, username, role, password, display_name='', actor='setup', must_change=True):
        username = (username or '').strip()
        if not re.fullmatch(r'[A-Za-z0-9._@-]{3,64}', username):
            raise AuthError('Username: 3–64 letters, digits, dot, dash, underscore or @.', 400)
        if role not in ROLES:
            raise AuthError('Role must be Analyst, Reviewer or Admin.', 400)
        check_policy(password, username)
        if self.db.one('SELECT id FROM users WHERE username=?', (username,)):
            raise AuthError('That username already exists.', 409)
        with self.db.tx() as c:
            c.execute('INSERT INTO users(username,display_name,role,pw_hash,must_change_pw,created,created_by) VALUES(?,?,?,?,?,?,?)',
                      (username, (display_name or username).strip()[:100], role, hash_password(password), 1 if must_change else 0, now(), actor))
            uid = c.execute('SELECT id FROM users WHERE username=?', (username,)).fetchone()[0]
            self.db.audit('user.created', None, {'user': username, 'role': role, 'by': actor}, actor=actor, conn=c)
        return self._public(self.get(uid))

    def update_user(self, uid, actor, role=None, active=None, display_name=None, reset_password=None, reset_mfa=False, unlock=False):
        u = self.get(uid)
        changes = {}
        with self.db.tx() as c:
            if role is not None and role != u['role']:
                if role not in ROLES:
                    raise AuthError('Unknown role.', 400)
                if u['role'] == 'Admin' and role != 'Admin' and self._admins(c) <= 1:
                    raise AuthError('At least one active Admin must remain.', 400)
                c.execute('UPDATE users SET role=? WHERE id=?', (role, uid))
                changes['role'] = [u['role'], role]
            if active is not None and bool(active) != bool(u['active']):
                if not active and u['role'] == 'Admin' and self._admins(c) <= 1:
                    raise AuthError('At least one active Admin must remain.', 400)
                c.execute('UPDATE users SET active=? WHERE id=?', (1 if active else 0, uid))
                if not active:
                    c.execute('UPDATE web_sessions SET revoked=1 WHERE user_id=?', (uid,))
                changes['active'] = bool(active)
            if display_name:
                c.execute('UPDATE users SET display_name=? WHERE id=?', (display_name.strip()[:100], uid))
            if reset_password:
                check_policy(reset_password, u['username'])
                c.execute('UPDATE users SET pw_hash=?, must_change_pw=1, failed_attempts=0, locked_until=NULL WHERE id=?', (hash_password(reset_password), uid))
                c.execute('UPDATE web_sessions SET revoked=1 WHERE user_id=?', (uid,))
                changes['password'] = 'reset (must be changed at next sign-in)'
            if reset_mfa:
                c.execute('UPDATE users SET mfa_secret=NULL, mfa_pending=NULL, mfa_enabled=0, mfa_last_counter=0 WHERE id=?', (uid,))
                changes['mfa'] = 'reset'
            if unlock:
                c.execute('UPDATE users SET failed_attempts=0, locked_until=NULL WHERE id=?', (uid,))
                changes['unlocked'] = True
            if changes:
                self.db.audit('user.updated', None, {'user': u['username'], 'changes': changes}, actor=actor, conn=c)
        return self._public(self.get(uid))

    @staticmethod
    def _admins(c):
        return c.execute("SELECT COUNT(*) FROM users WHERE role='Admin' AND active=1").fetchone()[0]

    # ------------------------------------------------------------ sign-in
    def login(self, username, password, code, ip, user_agent, require_mfa=False):
        u = self.db.one('SELECT * FROM users WHERE username=?', ((username or '').strip(),))
        if not u or not u['active']:
            verify_password(password or '', 'scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=')  # same timing
            self.db.audit('auth.failed', None, {'user': (username or '')[:64], 'reason': 'unknown or inactive account'}, actor=(username or '?')[:64])
            raise AuthError('Wrong username or password.')
        if u['locked_until'] and _utc(u['locked_until']) > datetime.now(timezone.utc):
            raise AuthError(f'Account locked after {MAX_FAILURES} failed sign-ins. Try again after {u["locked_until"][11:16]} UTC or ask an Admin.', 423)
        if not verify_password(password or '', u['pw_hash']):
            fails = u['failed_attempts'] + 1
            lock = (datetime.now(timezone.utc) + timedelta(minutes=LOCK_MINUTES)).isoformat(timespec='seconds') if fails >= MAX_FAILURES else None
            with self.db.tx() as c:
                c.execute('UPDATE users SET failed_attempts=?, locked_until=? WHERE id=?', (0 if lock else fails, lock, u['id']))
                self.db.audit('auth.failed', None, {'user': u['username'], 'reason': 'wrong password', 'locked': bool(lock)}, actor=u['username'], conn=c)
            raise AuthError('Wrong username or password.')
        if u['mfa_enabled']:
            if not code:
                raise AuthError('Enter the 6-digit code from your authenticator app.', 401, 'mfa_required')
            secret = crypto.decrypt(u['mfa_secret']).decode()
            counter = totp_match(secret, code, u['mfa_last_counter'])
            if counter is None:
                with self.db.tx() as c:
                    fails = u['failed_attempts'] + 1
                    lock = (datetime.now(timezone.utc) + timedelta(minutes=LOCK_MINUTES)).isoformat(timespec='seconds') if fails >= MAX_FAILURES else None
                    c.execute('UPDATE users SET failed_attempts=?, locked_until=? WHERE id=?', (0 if lock else fails, lock, u['id']))
                    self.db.audit('auth.failed', None, {'user': u['username'], 'reason': 'wrong MFA code'}, actor=u['username'], conn=c)
                raise AuthError('The authenticator code is wrong or already used.', 401, 'mfa_required')
        else:
            counter = None
        token, csrf, ts = secrets.token_urlsafe(32), secrets.token_urlsafe(24), now()
        with self.db.tx() as c:
            c.execute('UPDATE users SET failed_attempts=0, locked_until=NULL, last_login=?, last_login_ip=?' +
                      (', mfa_last_counter=?' if counter else '') + ' WHERE id=?', (ts, ip, *([counter] if counter else []), u['id']))
            c.execute('INSERT INTO web_sessions(id,user_id,csrf,created,last_seen,ip,user_agent) VALUES(?,?,?,?,?,?,?)',
                      (_sid(token), u['id'], csrf, ts, ts, ip, (user_agent or '')[:200]))
            self.db.audit('auth.login', None, {'user': u['username'], 'mfa': bool(u['mfa_enabled'])}, actor=u['username'], conn=c)
        return token, self.status(self.get(u['id']), csrf, require_mfa)

    def status(self, u, csrf, require_mfa=False):
        return dict(user=self._public(u), csrf=csrf, idle_minutes=self.idle,
                    mfa_setup_required=bool(require_mfa and not u['mfa_enabled']), must_change_pw=bool(u['must_change_pw']))

    def session(self, token, ip=None):
        """The signed-in user for a session cookie, or None if missing, revoked, idle too long or too old."""
        if not token:
            return None
        s = self.db.one('SELECT * FROM web_sessions WHERE id=?', (_sid(token),))
        if not s or s['revoked']:
            return None
        t = datetime.now(timezone.utc)
        if t - _utc(s['last_seen']) > timedelta(minutes=self.idle) or t - _utc(s['created']) > timedelta(hours=self.max_hours):
            with self.db.tx() as c:
                c.execute('UPDATE web_sessions SET revoked=1 WHERE id=?', (s['id'],))
            return None
        u = self.db.one('SELECT * FROM users WHERE id=?', (s['user_id'],))
        if not u or not u['active']:
            return None
        if t - _utc(s['last_seen']) > timedelta(seconds=30):
            with self.db.tx() as c:
                c.execute('UPDATE web_sessions SET last_seen=? WHERE id=?', (now(), s['id']))
        return dict(user=u, csrf=s['csrf'], session_id=s['id'])

    def logout(self, token):
        if token:
            with self.db.tx() as c:
                c.execute('UPDATE web_sessions SET revoked=1 WHERE id=?', (_sid(token),))

    def change_password(self, uid, old, new):
        u = self.get(uid)
        if not verify_password(old or '', u['pw_hash']):
            raise AuthError('Current password is wrong.', 400)
        if old == new:
            raise AuthError('Choose a new password.', 400)
        check_policy(new, u['username'])
        with self.db.tx() as c:
            c.execute('UPDATE users SET pw_hash=?, must_change_pw=0 WHERE id=?', (hash_password(new), uid))
            self.db.audit('auth.password_changed', None, {'user': u['username']}, actor=u['username'], conn=c)

    # ------------------------------------------------------------ MFA
    def mfa_begin(self, uid):
        u = self.get(uid)
        secret = new_totp_secret()
        with self.db.tx() as c:
            c.execute('UPDATE users SET mfa_pending=? WHERE id=?', (crypto.encrypt(secret.encode()), uid))
        uri = otpauth_uri(secret, u['username'])
        return dict(secret=' '.join(secret[i:i + 4] for i in range(0, len(secret), 4)), uri=uri, qr_svg=qr_svg(uri))

    def mfa_confirm(self, uid, code):
        u = self.get(uid)
        if not u['mfa_pending']:
            raise AuthError('Start MFA set-up first.', 400)
        secret = crypto.decrypt(u['mfa_pending']).decode()
        counter = totp_match(secret, code)
        if counter is None:
            raise AuthError('That code does not match — check the time on your phone and try the next code.', 400)
        with self.db.tx() as c:
            c.execute('UPDATE users SET mfa_secret=mfa_pending, mfa_pending=NULL, mfa_enabled=1, mfa_last_counter=? WHERE id=?', (counter, uid))
            self.db.audit('auth.mfa_enabled', None, {'user': u['username']}, actor=u['username'], conn=c)

    def mfa_disable(self, uid, password, require_mfa=False):
        u = self.get(uid)
        if require_mfa:
            raise AuthError('MFA is required for all users on this server.', 400)
        if not verify_password(password or '', u['pw_hash']):
            raise AuthError('Password is wrong.', 400)
        with self.db.tx() as c:
            c.execute('UPDATE users SET mfa_secret=NULL, mfa_pending=NULL, mfa_enabled=0 WHERE id=?', (uid,))
            self.db.audit('auth.mfa_disabled', None, {'user': u['username']}, actor=u['username'], conn=c)

    def active_sessions(self):
        cut = (datetime.now(timezone.utc) - timedelta(minutes=self.idle)).isoformat(timespec='seconds')
        return [dict(user=r['username'], ip=r['ip'], created=r['created'], last_seen=r['last_seen'], user_agent=r['user_agent'])
                for r in self.db.query('SELECT s.*, u.username FROM web_sessions s JOIN users u ON u.id=s.user_id WHERE s.revoked=0 AND s.last_seen>=? '
                                       'ORDER BY s.last_seen DESC', (cut,))]
