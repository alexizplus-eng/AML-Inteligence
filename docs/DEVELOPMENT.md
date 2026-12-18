# AML Intelligence — developer guide

For the next developer: how the code is organised, how to work on it, how to release it, and why key decisions were made.

## 1. Get running in under an hour

```
git clone <your private repository>        (or run SETUP_GIT.bat in the project folder)
python -m venv .venv && .venv\Scripts\activate            (Linux/macOS: source .venv/bin/activate)
pip install -r requirements.lock pytest httpx
cd frontend && npm ci && npm run build && cd ..
python -m pytest -q                                          (includes the reliability regressions)
python backend/launcher.py                                   (desktop)   ·   START_WEB.bat (web version)
```

Frontend development with live reload: start the backend on port 8765, then `cd frontend && npm run dev`.

## 2. How the code is organised

| Part | Where | What it does |
| --- | --- | --- |
| API | `backend/aml_intel/api/app.py` | FastAPI routes, security headers, desktop token / web sessions, disclosure checks |
| Cases, decisions, review | `services.py` | Cases, documents, candidates, decisions, four-eyes and risk-based review, findings, dashboard |
| Identity matching | `identity/` | Names (all scripts), partial dates, countries, the assessment engine, provider result check |
| Report reading | `ingestion/` | PDF text (PDFium), provider readers (Bridger, World-Check, WorldCompliance), OCR |
| Screening and research | `screening/`, `research/` | Official sanctions lists (local matching), public-source research |
| Regulatory change | `news/` | OFAC and seven regulators, team inbox, applicability |
| UBO Check | `ubo.py`, `ubo_registers.py` | Declared vs register owners, layers, thresholds |
| Team work (1.9) | `workqueue.py`, `clearances.py`, `register.py` | My work, cleared-hit memory, customer register |
| Storage and security | `storage/db.py`, `security/crypto.py` | SQLite, migrations, Fernet-encrypted data columns, HMAC hash-chained audit |
| Web sign-in | `webauth.py` | Users, roles (Analyst/Reviewer/Admin), TOTP, sessions, role rules per route |
| Interface | `frontend/src` | React + TypeScript; built into `backend/aml_intel/web` (committed, served by the app) |

Data flow: upload → `ingestion` reads the PDF in a separate process → candidates stored encrypted → `identity.engine` assesses each one → the analyst decides in the Match Review Center → decision (append-only) → review policy → audit.

## 3. Rules that every change must keep

1. **The analyst decides.** The application never records "clear", "no match" or "not a PEP" because nothing was found. A failed or unconfigured source makes the result INCOMPLETE. Cleared-hit memory only *offers* an earlier clearance; a person records the decision.
2. **No personal data in the audit text.** Audit details hold identifiers, counts and fingerprints. Reasons that may name people are kept encrypted with the record.
3. **Personal data only in encrypted columns.** Look-ups use keyed fingerprints (`crypto.mac`), never clear text in an index.
4. **External calls only after the disclosure screen**, only to official or open sources, never bypassing robots.txt, CAPTCHAs or firewalls.
5. **No real customer data** in code, tests, samples or documents. `tools/privacy_scan.py` enforces it.
6. **No invented facts**: no endpoint, company, deadline or obligation that has not been checked. Target dates are internal targets set by people.
7. **Complete code only**: no TODO, placeholder or "rest stays the same" (checked by the release gate).

## 4. Changing the database

Add a new numbered entry to `MIGRATIONS` in `storage/db.py` and raise `SCHEMA_VERSION`. Migrations are additive (new tables or columns); a backup of the database is taken automatically before a migration runs. Add a test that opens an older database.

## 5. Releasing a version

1. Update `VERSION` in `backend/aml_intel/config.py`, the README title, and add a `## <version>` section at the top of `RELEASE_NOTES.md`.
2. `cd frontend && npm run build`
3. `python tools/release_check.py`: everything must pass.
4. Commit and push; CI repeats the checks on Linux, runs the tests on Windows and audits the dependencies.
5. Windows installer: `python tools/windows_installer/build_installer.py --runtime <win-64 Python env>` (see the script header). Install it on a clean Windows 10/11 machine before distributing.

Dependencies: change `requirements.txt`, then regenerate the lock with
`uv pip compile requirements.txt --universal --python-version 3.12 -o requirements.lock` and run the full tests.

## 6. Decisions and why

| Decision | Why |
| --- | --- |
| SQLite for the desktop app | One file, no server, works offline; encrypted columns. For the multi-user web version, PostgreSQL is the recommended next step. |
| No scraping around access restrictions | CySEC's robots.txt forbids it and FSC Mauritius uses a firewall; the brief forbids bypassing. Lawful alternatives (IOSCO I-SCAN, ESMA, manual import) were added instead. |
| INCOMPLETE instead of "clear" | A failed search must never look like a clean result. |
| Provider marks are re-checked | Real reports showed provider ticks and scores that the data did not support. |
| Built interface committed | The application serves it directly; users and the installer need no Node.js. CI checks it matches the source. |
| Fingerprints for look-ups | Find a customer or listed record without storing names or numbers in clear text. |

## 7. Adding a report format or a source

- **Report format**: write a reader function in `ingestion/providers.py` (detect the layout, return candidates with page evidence and the customer block) and add it to `READERS`. It appears in Settings → Report formats. Add fictional sample PDFs and tests. Anything not recognised keeps going through the general reader.
- **Updates source**: administrators add official RSS/Atom feeds or check-by-hand pages in the application (Sources & coverage → Add a source); they are stored in the database settings. Sources that need special reading (an HTML listing, an API) are added in `news/authorities.py` with fixtures and tests.
- **Sanctions list changes** come from `screening/listdiff.py`: each stored official list is compared with the previous download by reference number.

## 8. Recommended next steps (not built)

Company single sign-on (Microsoft Entra ID) · PostgreSQL and a job queue for the web version · daily live checks of each external source with alerts · structured logs and error tracking without personal data · external penetration test · code-signed installer · splitting `api/app.py` into one module per area.

## 2.2.0 offline Windows build

Run `python tools/windows_installer/build_offline.py` on Windows with the trusted 1.8.1 portable ZIP in dist_windows. It checks the archive, reuses only runtime files, icon and launcher, refreshes the app and guide, builds a .NET Framework installer and checks the embedded payload. Test first launch and the shortcuts in a clean Windows profile before distribution. The web component in frontend/public is copied by Vite.
