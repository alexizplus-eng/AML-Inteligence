# Phase 0 — Assessment of the existing system (FOREX-COMPLIANCE.md)

Read-only review of AML Intelligence 1.3.1, carried out on 12 December 2026 before any Phase 1 change.

## 1. What exists

| Area | Where | Notes |
|---|---|---|
| Stack | `backend/` Python 3.11+ FastAPI · `frontend/` React 18 + TypeScript + Vite, built into `backend/aml_intel/web` | Desktop app: local server on 127.0.0.1, opens in an Edge/Chrome app window (`backend/launcher.py`). |
| Storage | `backend/aml_intel/storage/db.py` | SQLite, schema migrations via `PRAGMA user_version` (v2), automatic pre-migration backup, Fernet-encrypted `data` columns (key wrapped with Windows DPAPI). |
| Audit | `db.audit()` / `verify_audit()` | Keyed HMAC hash chain; tamper-evident; detail must not hold personal data. |
| Authentication / roles | `api/app.py` guard; `services.py` supervisors | Single analyst workstation. Per-launch session token. The analyst is the OS user (`storage/db.analyst()`). **Reviewer** capability = supervisors with PBKDF2 PINs (four-eyes, lock-out after 5 failures). No multi-user login or administrator role. |
| Screening | `screening/sanctions.py`, `screening/lists/*` | OFAC SDN + Consolidated, UN, UK, EU lists downloaded from official hosts, cached with SHA-256, matched locally. |
| Report analysis / identity | `ingestion/*`, `identity/*` | Bridger, World-Check, WorldCompliance readers; deterministic identity engine; provider result check. |
| Research connectors | `research/*` | 15 keyless public connectors + optional keyed ones; consent required. |
| Background work | `jobs.py` (thread pool with progress), `scheduler.py` (Windows Task Scheduler for `--monitor`) | No in-app periodic scheduler yet. |
| Notifications | none | Only in-app toasts and dashboard counts. No e-mail. |
| UI patterns | `frontend/src/ui.tsx` (Card, Badge, Alert, Modal, Tabs, DataTable, JobPanel), hash routing in `App.tsx` | Sidebar groups: Workspace, Investigation, Operations, Administration. |
| Tests | `tests/` (unit, API, legacy, e2e Playwright) | **Baseline: 163 passed, 6 subtests passed (58.7 s)** — `python -m pytest -q`. |

## 2. Licensed entities, licence types, jurisdictions

**Not configured anywhere.** No setting, table or file holds the group's licensed entities. Proposal (built in Phase 1): an
"Our licensed entities" configuration screen (name, regulator, licence type, jurisdiction, services, client types). It starts
empty — no entity is pre-filled or invented — and every news item's applicability stays **Unconfirmed** until a person decides.

## 3. Reuse vs new

| Reuse | New |
|---|---|
| Encrypted SQLite + migrations, audit chain, supervisors/PIN (reviewer sign-off), JobManager, SSRF-safe URL checks (`criteria/evidence.py`), UI kit | Source catalogue, OFAC news connector, Federal Register connector, news items with versions, team inbox, personal read state, append-only review history, evidence attachments, entity configuration, in-app periodic refresh |

## 4. Data flow (Phase 1)

Official source → allow-listed HTTPS fetch (timeout, retry with back-off, size limit, redirect validation) → parser →
normalised notice → content hash → new item / new version / unchanged → inbox (team status) + personal read state →
analyst work (assign, comment, evidence, propose closure) → reviewer approval with PIN → closed. News never writes to
screening tables, lists or case decisions.

## 5. Migration and rollback

* Migration v3 only **adds** tables (`news_*`) and triggers; existing tables are untouched. The app copies the database to
  `aml_intelligence.pre-migration-v2.sqlite3` before migrating.
* Rollback: close the app, restore the pre-migration copy, reinstall 1.3.1. Or keep v3 and switch the news feature off in
  Settings — the rest of the app does not depend on it.

## 6. Integration dependencies

| Source | Verified | Access | Notes |
|---|---|---|---|
| OFAC Recent Actions — `https://ofac.treasury.gov/recent-actions` | Yes (official site, 12 Dec 2026) | Public web page (HTML) | OFAC **retired its RSS feed on 31 Jan 2025**, so the page is read directly. Official categories: Sanctions List Updates, General Licenses, Regulations and Guidance, Enforcement Actions, Miscellaneous. |
| Federal Register API — `https://www.federalregister.gov/api/v1/documents.json?conditions[agencies][]=foreign-assets-control-office` | Yes (official documented API, 12 Dec 2026) | JSON API, no key | OFAC rules, general licences published as rules, sanctions-action notices. |

The build environment cannot open either host (network allow-list), so live fetching is **not verified from here**; it runs
on the user's PC. Parsers are tested against synthetic fixtures that follow the verified page structure.

## 7. Highest risks

1. **No multi-user access control.** Server-side enforcement is limited to: reviewer actions need a supervisor PIN and a
   different person from the proposer; everything else is the local OS user. A shared team deployment needs real
   authentication (out of scope; flagged).
2. **HTML page changes.** OFAC may change its page layout; the parser fails loudly (source shows "failing", last data kept).
3. **Legal interpretation.** "Why it may matter" and "Suggested action" are rule-based suggestions, clearly labelled; a
   reviewer owns applicability and sign-off.
4. **Screening confusion.** A news item must never look like a screening result — kept in a separate module, separate menu
   group, and tested.

## 8. Proposed changes by phase

Phase 1 (this delivery): OFAC news + source catalogue + team inbox + entity configuration. Phases 2–8 stay in the backlog
(see FOREX-COMPLIANCE.md) and are started one at a time on request.
