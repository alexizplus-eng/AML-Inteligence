# Technical documentation

## 1. Architecture decision

| Option considered | Verdict |
|---|---|
| Tkinter (v0.30) | Rejected — the brief excludes it as primary UI; limited layout, no resizable multi-pane workspace, logic was entangled with widgets. |
| PySide6 native | Viable, but a large dependency (~250 MB), slower to iterate on visual design, and hard to automate GUI tests. |
| **FastAPI backend + React/TypeScript UI, opened in an Edge app window** | **Chosen.** Professional, accessible UI; business logic fully separated and testable; GUI testable with Playwright; zero extra runtime for users (Edge ships with Windows 10/11); the UI is pre-built, so end users need only Python (or the packaged exe). |
| SQLite → PostgreSQL | SQLite now (single-analyst workstation); all SQL is in `storage/db.py` and `services.py`, plain SQL with no SQLite-only features except `PRAGMA` calls, so a PostgreSQL port is contained. |

## 2. Architecture diagram

```mermaid
flowchart LR
  subgraph Desktop["Analyst workstation (Windows)"]
    UI["React + TypeScript UI<br/>(Edge app window)"]
    subgraph Server["Local server 127.0.0.1 · per-session token"]
      API["api/app.py<br/>FastAPI routes, guard, CSP"]
      JOBS["jobs.py<br/>background jobs · progress · cancel"]
      SVC["services.py<br/>cases · candidates · decisions · findings · tasks"]
      ING["ingestion/<br/>reader (isolated process) · parser · OCR"]
      ID["identity/<br/>engine · names · dates · countries"]
      SAN["screening/<br/>sanctions cache + official list parsers"]
      RES["research/<br/>engine + 15 public connectors + keyed optional"]
      AI["ai/orchestrator<br/>(OpenAI · disabled by default)"]
      REP["reports/<br/>PDF · DOCX · XLSX · HTML · JSON"]
      SEC["security/crypto<br/>Fernet + DPAPI"]
      DB[("SQLite<br/>encrypted payloads<br/>audit hash chain")]
      FILES[("documents/*.bin<br/>encrypted PDFs")]
      LISTS[("lists/*.xml<br/>public lists + SHA-256")]
    end
    TESS["Tesseract OCR<br/>(optional, local)"]
  end
  EXT["Official lists (OFAC, UN, UK, EU)<br/>Public APIs (GDELT, Wikidata, GLEIF, GOV.UK…)"]
  OAI["OpenAI API<br/>(only if authorised)"]
  UI -- JSON/HTTPS-free loopback --> API
  API --> JOBS --> SVC
  SVC --> ING & ID & REP
  SVC --> DB
  SVC --> FILES
  JOBS --> SAN --> LISTS
  JOBS --> RES
  SAN -. validated HTTPS .-> EXT
  RES -. consent · names only .-> EXT
  AI -. minimised evidence pack .-> OAI
  ING --> TESS
  SVC --> SEC
```

## 3. Module map (`backend/aml_intel`)

| Module | Responsibility |
|---|---|
| `config.py` | Version, names, limits, data folder (`%LOCALAPPDATA%\AML_Intelligence`), resource folder (works when frozen). |
| `security/crypto.py` | Fernet data key; DPAPI wrapping on Windows; keyed MAC for the audit chain. |
| `storage/db.py` | Schema, versioned migrations (`PRAGMA user_version`, pre-migration backup), transactions, audit chain + verification, settings, encrypted secrets, online backup. |
| `services.py` | All domain operations and integrity rules (case isolation, append-only decisions, drafts, corrections, split/merge, findings de-duplication, dashboard). |
| `ingestion/reader.py` | PDF validation; text extraction in a spawned child process with timeout and crash detection; page rendering and text-search highlight boxes (PDFium serialised by a lock). |
| `ingestion/ocr.py` | Optional Tesseract OCR with per-page confidence; page budget. |
| `ingestion/parser.py` | Provider-agnostic candidate segmentation across pages; 25 field families with synonyms; inline-field splitting; source-date separation; count / page-marker reconciliation; injection detection. |
| `identity/*` | Normalisation, transliteration, name similarity (Jaro-Winkler + token alignment + variant groups), partial-date logic, ISO country mapping, rule engine and preliminary assessment. |
| `screening/sanctions.py` + `lists/` | Official list download (ported v0.30 redirect/host validation), cache with SHA-256 and age, token index, local screening, simulated demo list. |
| `research/*` | Ported v0.30 connectors (rate limiting, GDELT cooldown, size limits) + engine: query variants, manual links, topic & legal-stage hints, finding conversion. |
| `ai/orchestrator.py` | OpenAI evidence review (schema, citation validation, decision-language rejection, cost/limit), deterministic draft comment. |
| `reports/builder.py` | One report model → five renderers; audit reference + SHA-256. |
| `bulk.py` | CSV/XLSX import, validation, duplicates, batch screening, export; monitoring rescreen with diffs. |
| `jobs.py` | Thread-pool jobs with per-source status, elapsed time, cancellation. |
| `api/app.py` | REST API, security middleware, SPA hosting. |
| `branding.py` | Official XM logo download (host-locked) and image normalisation. |
| `scheduler.py` | Windows Task Scheduler task for headless `--monitor` rescreens. |
| `research/opensanctions.py` | Optional OpenSanctions matching API connector. |
| `demo/generate.py` | Fictional demo customer, report PDF, simulated findings and list. |

Frontend (`frontend/src`): `App.tsx` (shell, routing, active case), `ui.tsx` (design-system components), `api.ts` (client, job polling), `pages/*` (one file per area; `MatchCenter.tsx` is the core workspace).

## 4. Investigation workflow

```mermaid
flowchart TD
  A[Create customer profile<br/>duplicate check] --> B[Import screening PDF(s)]
  B --> C[Isolated extraction · OCR · parse<br/>warnings: counts, pages, injection]
  C --> D[Deterministic identity assessment per candidate]
  D --> E[Match Review Center<br/>compare · inspect page · correct/split/merge]
  E --> F{Need more evidence?}
  F -- yes --> G[Sanctions screening (local)<br/>Public research (consent, names only)]
  G --> H[Evidence register<br/>verify originals]
  H --> E
  F -- no --> I[Analyst decision + rationale<br/>append-only history]
  I --> J[Report PDF/DOCX/XLSX/HTML/JSON<br/>audit reference]
  J --> K[Review date → monitoring rescreen]
```

## 5. Data model (SQLite, schema v2)

Plaintext columns are limited to identifiers, states and timestamps; everything personal is in encrypted `data` blobs.

| Table | Key columns (plaintext) | Encrypted `data` contents |
|---|---|---|
| `cases` | id, ref `AML-YYYY-NNNNN`, subject_type, status, is_demo, review_due, created_at/by | customer profile |
| `documents` | id, case_id, sha256, size, page_count, status, stored_name | filename, provider hint, declared/extracted counts, warnings, injection lines, unassigned lines, OCR info |
| `pages` | document_id, page_no | text, method, status, OCR confidence |
| `candidates` | id, case_id, document_id, seq, state (active/superseded), origin (extracted/manual/split/merge) | name, pages, attributes (value · page · line · evidence · source · original value), raw lines, warnings, history, parent ids, assessment |
| `decisions` | id, case_id, candidate_id, decision, analyst, created_at, supersedes_id, review_status (v2) | rationale, references, follow-up, context snapshot |
| `decision_reviews` (v2) | id, decision_id, case_id, supervisor, outcome, created_at | supervisor comment |
| `drafts` | candidate_id, updated_at | in-progress decision, rationale, references |
| `findings` | id, case_id, candidate_id, verification, is_simulated, dedupe_key | title, publisher, URL, dates, query, extract, source, topic, legal stage, comment, provenance, history |
| `runs` | id, case_id, kind (sanctions/research), status, started/finished | results, per-source status, errors, monitoring diff |
| `tasks` | id, case_id, due, done | title, author |
| `audit` | id, ts, actor, action, case_id, detail (ids only), prev_hash, hash | — (no personal data by design) |
| `settings` | key, value / secret (encrypted) | API keys |

Migrations: add `MIGRATIONS[n]`, bump `SCHEMA_VERSION`; a copy of the database is taken before migrating. Newer schemas are refused rather than corrupted.

## 6. Identity rules (summary)

* **Strong identifiers:** full DOB / incorporation date, ID/passport number, registration number, LEI, entity type. **Weak:** nationality, residence, place of birth, gender, occupation. **Context only:** associations, reason listed, risk category, source dates, provider score.
* Preliminary assessment: any strong contradiction → *Conflicting* (never "exclusion"); name agreement + exact strong identifier → *Strong — review required*; name agreement + partial strong or ≥2 weak agreements → *Possible*; name only → *Insufficient*.
* Nationality/residence differences → *Requires verification* (dual nationality, relocation).
* Ambiguous numeric dates (03/04/1980) are evaluated under both readings and flagged.

## 7. UI design system

* Palette: brand red `#D91624`, ink `#172333`, neutral greys; status colours with ≥ 4.5:1 text contrast (green agreement, amber verification, red contradiction, purple conflicting/simulated). Light and dark themes via CSS variables (`frontend/src/styles.css`).
* Typography: Segoe UI Variable / Segoe UI (native Windows), monospace Cascadia Mono for references/hashes.
* Components: cards, metric tiles (click-through), sortable/searchable tables, badges, alerts, tabs, modals, toasts, job panel with per-source progress, resizable splitters, autosaving forms.
* Accessibility: keyboard shortcuts, focus rings, ARIA roles on tabs/dialogs/radiogroups/separators, no colour-only status (every badge has text).
* Layout tested at 1280×720, 1366×768 and 1600×1000; the sidebar auto-collapses in the Match Review Center below 1600 px; panels remember their sizes.
* Branding: XM-inspired colours only. No logo is bundled or recreated — an approved logo can be uploaded (Settings → Branding).

## 8. Development

```
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements-dev.txt
python -m pytest                      # unit, integration, API, legacy connector tests
python -m playwright install chromium # once, for GUI tests
python -m pytest tests/e2e            # browser tests (set AML_E2E_CHROME to a Chrome/Edge path if needed)
python tools/benchmark.py             # synthetic extraction benchmark
cd frontend && npm install && npm run build   # rebuilds backend/aml_intel/web (Node 18+)
python backend/launcher.py
```
Frontend dev server: `npm run dev` (proxies `/api` to port 8765; start the backend with `AML_PORT=8765` and put the session token into `localStorage['aml-dev-token']`).

## 9. Windows build
`BUILD_WINDOWS_EXE.bat` runs PyInstaller with `aml_intelligence.spec` (onedir, windowed — no console; logs in `logs\app.log`). The spec bundles the web UI, PDFium binaries and ReportLab/python-docx data. **Verified on Linux only**; on Windows, build, then run `dist\AML_Intelligence\AML_Intelligence.exe`, load the demo, import a PDF and export a Word report before distributing. Code-signing is not configured (Windows SmartScreen may warn).

## 10. Assumptions
* Single analyst per installation; the Windows user name is recorded as the actor.
* Provider score scales differ by provider and are shown verbatim.
* "Monitoring" is on demand / at start-up; there is no Windows service.
* Day-first is the primary reading of numeric dates (European providers); the alternative reading is always evaluated.
