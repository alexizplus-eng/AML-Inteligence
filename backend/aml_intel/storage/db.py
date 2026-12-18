"""SQLite storage with versioned migrations, encrypted payload columns and a tamper-evident audit chain.

Plaintext columns are limited to identifiers, statuses and timestamps needed for filtering. Personal data
(customer profiles, extracted report text, candidate attributes, findings, rationale, notes) is stored in
encrypted ``data`` columns.
"""
import contextvars
import os
import getpass
import json
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path

from ..security import crypto

SCHEMA_VERSION = 10

MIGRATIONS = {
    1: """
    CREATE TABLE cases(
        id INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL, subject_type TEXT NOT NULL, status TEXT NOT NULL,
        is_demo INTEGER NOT NULL DEFAULT 0, review_due TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        created_by TEXT, data BLOB NOT NULL);
    CREATE TABLE documents(
        id INTEGER PRIMARY KEY, case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        sha256 TEXT NOT NULL, size INTEGER NOT NULL, page_count INTEGER, status TEXT NOT NULL,
        uploaded_at TEXT NOT NULL, stored_name TEXT NOT NULL, data BLOB NOT NULL);
    CREATE TABLE pages(
        document_id INTEGER NOT NULL REFERENCES documents(id) ON DELETE CASCADE, page_no INTEGER NOT NULL,
        data BLOB NOT NULL, PRIMARY KEY(document_id, page_no));
    CREATE TABLE candidates(
        id INTEGER PRIMARY KEY, case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE, seq INTEGER NOT NULL,
        state TEXT NOT NULL DEFAULT 'active', origin TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        data BLOB NOT NULL);
    CREATE TABLE decisions(
        id INTEGER PRIMARY KEY, case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE, decision TEXT NOT NULL,
        analyst TEXT NOT NULL, created_at TEXT NOT NULL, supersedes_id INTEGER, data BLOB NOT NULL);
    CREATE TABLE drafts(
        candidate_id INTEGER PRIMARY KEY REFERENCES candidates(id) ON DELETE CASCADE, updated_at TEXT NOT NULL, data BLOB NOT NULL);
    CREATE TABLE findings(
        id INTEGER PRIMARY KEY, case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        candidate_id INTEGER REFERENCES candidates(id) ON DELETE SET NULL, verification TEXT NOT NULL,
        is_simulated INTEGER NOT NULL DEFAULT 0, dedupe_key TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        data BLOB NOT NULL);
    CREATE TABLE runs(
        id INTEGER PRIMARY KEY, case_id INTEGER REFERENCES cases(id) ON DELETE CASCADE, kind TEXT NOT NULL,
        status TEXT NOT NULL, started_at TEXT NOT NULL, finished_at TEXT, data BLOB NOT NULL);
    CREATE TABLE tasks(
        id INTEGER PRIMARY KEY, case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
        due TEXT, done INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, data BLOB NOT NULL);
    CREATE TABLE audit(
        id INTEGER PRIMARY KEY, ts TEXT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, case_id INTEGER,
        detail TEXT NOT NULL, prev_hash TEXT NOT NULL, hash TEXT NOT NULL);
    CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT, secret BLOB);
    CREATE INDEX idx_candidates_case ON candidates(case_id);
    CREATE INDEX idx_findings_case ON findings(case_id);
    CREATE INDEX idx_decisions_candidate ON decisions(candidate_id);
    CREATE UNIQUE INDEX idx_findings_dedupe ON findings(case_id, candidate_id, dedupe_key);
    """,
    2: """
    ALTER TABLE decisions ADD COLUMN review_status TEXT NOT NULL DEFAULT 'Not required';
    CREATE TABLE decision_reviews(
        id INTEGER PRIMARY KEY, decision_id INTEGER NOT NULL REFERENCES decisions(id) ON DELETE CASCADE,
        case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE, supervisor TEXT NOT NULL, outcome TEXT NOT NULL,
        created_at TEXT NOT NULL, data BLOB NOT NULL);
    CREATE INDEX idx_reviews_decision ON decision_reviews(decision_id);
    """,
    # v3 — Regulatory news & team inbox (FOREX-COMPLIANCE Phase 1). Additive only; screening tables are untouched.
    3: """
    CREATE TABLE news_sources(
        id TEXT PRIMARY KEY, enabled INTEGER NOT NULL DEFAULT 1, interval_minutes INTEGER NOT NULL,
        last_attempt TEXT, last_success TEXT, last_error TEXT, consecutive_failures INTEGER NOT NULL DEFAULT 0,
        initial_import_done INTEGER NOT NULL DEFAULT 0, last_result TEXT);
    CREATE TABLE news_items(
        id INTEGER PRIMARY KEY, source_id TEXT NOT NULL, external_id TEXT NOT NULL, url TEXT NOT NULL, title TEXT NOT NULL,
        published TEXT, official_category TEXT, categories TEXT NOT NULL DEFAULT '[]', priority TEXT NOT NULL,
        priority_reason TEXT NOT NULL, priority_overridden INTEGER NOT NULL DEFAULT 0, version INTEGER NOT NULL DEFAULT 1,
        historical INTEGER NOT NULL DEFAULT 0, review_status TEXT NOT NULL, review_renewed INTEGER NOT NULL DEFAULT 0,
        owner TEXT, due TEXT, closure_proposed_by TEXT, first_seen TEXT NOT NULL, updated_at TEXT NOT NULL,
        entities TEXT NOT NULL DEFAULT '[]', UNIQUE(source_id, external_id));
    CREATE TABLE news_versions(
        id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES news_items(id), version INTEGER NOT NULL,
        content_hash TEXT NOT NULL, fetched_at TEXT NOT NULL, content TEXT NOT NULL, UNIQUE(item_id, version));
    CREATE TABLE news_reads(
        item_id INTEGER NOT NULL REFERENCES news_items(id), reader TEXT NOT NULL, version INTEGER NOT NULL, read_at TEXT NOT NULL,
        PRIMARY KEY(item_id, reader));
    CREATE TABLE news_events(
        id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES news_items(id), ts TEXT NOT NULL, actor TEXT NOT NULL,
        kind TEXT NOT NULL, data BLOB NOT NULL);
    CREATE TABLE news_evidence(
        id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES news_items(id), ts TEXT NOT NULL, actor TEXT NOT NULL,
        stored_name TEXT, sha256 TEXT, size INTEGER, data BLOB NOT NULL);
    CREATE INDEX idx_news_items_status ON news_items(review_status);
    CREATE INDEX idx_news_versions_item ON news_versions(item_id);
    CREATE INDEX idx_news_events_item ON news_events(item_id);
    -- Review history, published versions and evidence are append-only.
    CREATE TRIGGER news_events_no_update BEFORE UPDATE ON news_events BEGIN SELECT RAISE(ABORT, 'Review history is append-only'); END;
    CREATE TRIGGER news_events_no_delete BEFORE DELETE ON news_events BEGIN SELECT RAISE(ABORT, 'Review history is append-only'); END;
    CREATE TRIGGER news_versions_no_update BEFORE UPDATE ON news_versions BEGIN SELECT RAISE(ABORT, 'Published versions are append-only'); END;
    CREATE TRIGGER news_versions_no_delete BEFORE DELETE ON news_versions BEGIN SELECT RAISE(ABORT, 'Published versions are append-only'); END;
    CREATE TRIGGER news_evidence_no_update BEFORE UPDATE ON news_evidence BEGIN SELECT RAISE(ABORT, 'Evidence is append-only'); END;
    CREATE TRIGGER news_evidence_no_delete BEFORE DELETE ON news_evidence BEGIN SELECT RAISE(ABORT, 'Evidence is append-only'); END;
    """,
    # v4 — Phase 2: authority, document type, binding status, topic tags, reference, watchlist hits, possible entity impact.
    4: """
    ALTER TABLE news_items ADD COLUMN authority TEXT;
    ALTER TABLE news_items ADD COLUMN doc_type TEXT;
    ALTER TABLE news_items ADD COLUMN doc_type_reason TEXT;
    ALTER TABLE news_items ADD COLUMN binding TEXT;
    ALTER TABLE news_items ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';
    ALTER TABLE news_items ADD COLUMN reference TEXT;
    ALTER TABLE news_items ADD COLUMN watch TEXT NOT NULL DEFAULT '[]';
    ALTER TABLE news_items ADD COLUMN impact TEXT NOT NULL DEFAULT '[]';
    CREATE INDEX idx_news_items_authority ON news_items(authority);
    """,
    # v5 — web version: user accounts (roles, MFA), server-side sessions, IP address on audit records.
    5: """
    CREATE TABLE users(
        id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL, role TEXT NOT NULL,
        pw_hash TEXT NOT NULL, must_change_pw INTEGER NOT NULL DEFAULT 1, mfa_secret BLOB, mfa_pending BLOB, mfa_enabled INTEGER NOT NULL DEFAULT 0,
        mfa_last_counter INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, failed_attempts INTEGER NOT NULL DEFAULT 0,
        locked_until TEXT, created TEXT NOT NULL, created_by TEXT, last_login TEXT, last_login_ip TEXT);
    CREATE TABLE web_sessions(
        id TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), csrf TEXT NOT NULL, created TEXT NOT NULL, last_seen TEXT NOT NULL,
        ip TEXT, user_agent TEXT, revoked INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX idx_web_sessions_user ON web_sessions(user_id);
    ALTER TABLE audit ADD COLUMN ip TEXT;
    """,
    # v6 — UBO Check (separate from company screening). Personal data lives in the encrypted data column.
    6: """
    CREATE TABLE ubo_checks(
        id INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL, status TEXT NOT NULL, is_demo INTEGER NOT NULL DEFAULT 0,
        case_id INTEGER REFERENCES cases(id) ON DELETE SET NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
        created_by TEXT, data BLOB NOT NULL);
    CREATE INDEX idx_ubo_checks_case ON ubo_checks(case_id);
    """,
    # v7 — team work (case owner, internal target date, risk level), memory of cleared hits, customer register.
    # Lookups use keyed fingerprints (HMAC); names, dates and account numbers stay in the encrypted data column.
    7: """
    ALTER TABLE cases ADD COLUMN assignee TEXT;
    ALTER TABLE cases ADD COLUMN target_date TEXT;
    ALTER TABLE cases ADD COLUMN risk_level TEXT;
    CREATE TABLE clearances(
        id INTEGER PRIMARY KEY, customer_key TEXT NOT NULL, record_key TEXT NOT NULL, record_fp TEXT NOT NULL,
        case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE, candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
        decision_id INTEGER NOT NULL REFERENCES decisions(id) ON DELETE CASCADE, analyst TEXT NOT NULL, created_at TEXT NOT NULL,
        revoked INTEGER NOT NULL DEFAULT 0, data BLOB NOT NULL);
    CREATE INDEX idx_clearances_lookup ON clearances(customer_key, record_key);
    CREATE TABLE customer_register(
        id INTEGER PRIMARY KEY, account_key TEXT NOT NULL UNIQUE, imported_at TEXT NOT NULL, batch TEXT NOT NULL, data BLOB NOT NULL);
    """,
    # v8 — FATF monitoring: official listing status, listing changes, daily checks, team-entered country factors and the
    # application's own country risk scores. Public information only (no customer data), so not encrypted.
    8: """
    CREATE TABLE fatf_status(
        code TEXT PRIMARY KEY, status TEXT NOT NULL, measures TEXT, published TEXT, source_url TEXT, verified_at TEXT, verified_how TEXT);
    CREATE TABLE fatf_changes(
        id INTEGER PRIMARY KEY, code TEXT NOT NULL, change TEXT NOT NULL, old_status TEXT, new_status TEXT, published TEXT,
        checked_at TEXT NOT NULL, summary TEXT NOT NULL, source_url TEXT, score_before INTEGER, score_after INTEGER, origin TEXT NOT NULL);
    CREATE INDEX idx_fatf_changes_code ON fatf_changes(code);
    CREATE TABLE fatf_checks(
        id INTEGER PRIMARY KEY, started_at TEXT NOT NULL, finished_at TEXT, status TEXT NOT NULL, detail TEXT NOT NULL);
    CREATE TABLE country_factors(
        code TEXT NOT NULL, factor TEXT NOT NULL, value TEXT NOT NULL, source TEXT, as_of TEXT, reason TEXT, entered_by TEXT, entered_at TEXT,
        PRIMARY KEY(code, factor));
    CREATE TABLE country_scores(
        code TEXT PRIMARY KEY, score INTEGER NOT NULL, previous INTEGER, explanation TEXT, components TEXT NOT NULL, computed_at TEXT NOT NULL,
        changed_at TEXT);
    CREATE TABLE country_score_history(
        id INTEGER PRIMARY KEY, code TEXT NOT NULL, score INTEGER NOT NULL, previous INTEGER, explanation TEXT NOT NULL, changed_at TEXT NOT NULL);
    CREATE INDEX idx_country_score_history ON country_score_history(code);
    """,
    # v9 — FATF consolidated assessment ratings: every imported version of FATF's file (public information), with its notices.
    9: """
    CREATE TABLE fatf_ratings_versions(
        id INTEGER PRIMARY KEY, imported_at TEXT NOT NULL, sha256 TEXT NOT NULL UNIQUE, fatf_updated TEXT, filename TEXT NOT NULL,
        via TEXT NOT NULL, data TEXT NOT NULL, notices TEXT NOT NULL);
    """,
    10: """
    CREATE TABLE team_drafts(
        candidate_id INTEGER NOT NULL REFERENCES candidates(id) ON DELETE CASCADE,
        owner TEXT NOT NULL, updated_at TEXT NOT NULL, data BLOB NOT NULL,
        PRIMARY KEY(candidate_id, owner));
    CREATE INDEX IF NOT EXISTS idx_decisions_candidate_latest ON decisions(candidate_id, id DESC);
    CREATE INDEX IF NOT EXISTS idx_runs_case_kind_latest ON runs(case_id, kind, id DESC);
    CREATE INDEX IF NOT EXISTS idx_candidates_case_state ON candidates(case_id, state, seq);
    CREATE INDEX IF NOT EXISTS idx_findings_candidate ON findings(candidate_id);
    """,
}


def now():
    return datetime.now(timezone.utc).isoformat(timespec='seconds')


# Set per web request (signed-in user and client IP); empty in the desktop application.
CURRENT_ACTOR = contextvars.ContextVar('aml_actor', default=None)
CURRENT_IP = contextvars.ContextVar('aml_ip', default=None)


def analyst():
    if CURRENT_ACTOR.get():
        return CURRENT_ACTOR.get()
    try:
        return getpass.getuser() or 'analyst'
    except Exception:
        return 'analyst'


# Server environment variables that supply API keys (web version). Values set here override keys stored in Settings.
SECRET_ENV = {
    'openai': 'OPENAI_API_KEY',
    'OpenSanctions (optional key)': 'OPENSANCTIONS_API_KEY',
    'GNews (optional key)': 'GNEWS_API_KEY',
    'NewsData.io (optional key)': 'NEWSDATA_API_KEY',
    'Google via Serper (optional key)': 'SERPER_API_KEY',
    'Companies House (free key)': 'COMPANIES_HOUSE_API_KEY',
}


def secret_from_env(key):
    env = SECRET_ENV.get(key)
    return bool(env and os.environ.get(env, '').strip())


def _audit_fields(prev_hash, ts, actor, action, case_id, detail, ip):
    """Fields covered by the audit MAC. The IP joins the chain when present (web version); records without an IP keep the
    original field list, so audit trails written before version 5 still verify."""
    return [prev_hash, ts, actor, action, case_id, detail] + ([ip] if ip else [])


class Database:
    def __init__(self, path: Path):
        self.path = Path(path)
        self._lock = threading.RLock()
        self._local = threading.local()
        self.migrate()

    def conn(self):
        c = getattr(self._local, 'conn', None)
        if c is None:
            c = sqlite3.connect(self.path, timeout=30, check_same_thread=False)
            c.row_factory = sqlite3.Row
            c.execute('PRAGMA foreign_keys=ON')
            c.execute('PRAGMA journal_mode=WAL')
            c.execute('PRAGMA secure_delete=ON')
            self._local.conn = c
        return c

    @contextmanager
    def tx(self):
        with self._lock:
            c = self.conn()
            try:
                c.execute('BEGIN IMMEDIATE')
                yield c
                c.execute('COMMIT')
            except Exception:
                c.execute('ROLLBACK')
                raise

    def query(self, sql, args=()):
        return self.conn().execute(sql, args).fetchall()

    def one(self, sql, args=()):
        return self.conn().execute(sql, args).fetchone()

    def migrate(self):
        with self._lock:
            c = self.conn()
            current = c.execute('PRAGMA user_version').fetchone()[0]
            if current > SCHEMA_VERSION:
                raise RuntimeError(f'Database schema {current} is newer than this application ({SCHEMA_VERSION}). Use a newer version.')
            if current < SCHEMA_VERSION and self.path.exists() and self.path.stat().st_size > 0 and current > 0:
                backup = self.path.with_name(f'{self.path.stem}.pre-migration-v{current}.sqlite3')
                self.backup(backup)  # includes the latest committed WAL transactions
            for version in range(current + 1, SCHEMA_VERSION + 1):
                c.executescript('BEGIN;' + MIGRATIONS[version] + f'PRAGMA user_version={version}; COMMIT;')

    # ---------------------------------------------------------------- audit
    def audit(self, action, case_id=None, detail=None, actor=None, conn=None):
        """Append a tamper-evident audit record. ``detail`` must not contain personal data."""
        detail_s = json.dumps(detail or {}, sort_keys=True, default=str)
        ts = now()
        actor = actor or analyst()
        ip = CURRENT_IP.get()

        def write(c):
            prev = c.execute('SELECT hash FROM audit ORDER BY id DESC LIMIT 1').fetchone()
            prev_hash = prev[0] if prev else 'GENESIS'
            h = crypto.mac(json.dumps(_audit_fields(prev_hash, ts, actor, action, case_id, detail_s, ip)).encode())
            c.execute('INSERT INTO audit(ts,actor,action,case_id,detail,prev_hash,hash,ip) VALUES(?,?,?,?,?,?,?,?)',
                      (ts, actor, action, case_id, detail_s, prev_hash, h, ip))
        if conn is not None:
            write(conn)
        else:
            with self.tx() as c:
                write(c)

    def verify_audit(self):
        prev_hash = 'GENESIS'
        count = 0
        for r in self.query('SELECT * FROM audit ORDER BY id'):
            expected = crypto.mac(json.dumps(_audit_fields(prev_hash, r['ts'], r['actor'], r['action'], r['case_id'], r['detail'], r['ip'])).encode())
            if r['prev_hash'] != prev_hash or r['hash'] != expected:
                return dict(ok=False, checked=count, broken_at=r['id'], message=f'Audit chain broken at record {r["id"]} — records may have been altered or deleted.')
            prev_hash = r['hash']
            count += 1
        return dict(ok=True, checked=count, message=f'{count} audit records verified; chain intact.')

    # ---------------------------------------------------------------- settings
    def get_setting(self, key, default=None):
        r = self.one('SELECT value FROM settings WHERE key=?', (key,))
        return json.loads(r['value']) if r and r['value'] is not None else default

    def set_setting(self, key, value):
        with self.tx() as c:
            c.execute('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
                      (key, json.dumps(value)))

    def get_secret(self, key):
        env = SECRET_ENV.get(key)
        if env and os.environ.get(env, '').strip():          # set on the server (web version) — never sent to the browser
            return os.environ[env].strip()
        r = self.one('SELECT secret FROM settings WHERE key=?', ('secret:' + key,))
        return crypto.decrypt(r['secret']).decode() if r and r['secret'] else None

    def set_secret(self, key, value):
        with self.tx() as c:
            if value:
                c.execute('INSERT INTO settings(key,secret) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET secret=excluded.secret',
                          ('secret:' + key, crypto.encrypt(value.encode())))
            else:
                c.execute('DELETE FROM settings WHERE key=?', ('secret:' + key,))

    def backup(self, dest: Path):
        dest = Path(dest)
        with self._lock:
            target = sqlite3.connect(dest)
            try:
                self.conn().backup(target)
            finally:
                target.close()
        return dest
