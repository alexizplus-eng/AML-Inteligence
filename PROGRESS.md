# FOREX-COMPLIANCE — progress

| Phase | Status | Notes |
|---|---|---|
| 0 Understand the existing system | **Done** (12 Dec 2026) | `docs/PHASE0_ASSESSMENT.md` |
| 1 OFAC news and team inbox | **Done — live-verified** on the user's PC (12 Dec 2026, 1.4.1) | See below |
| 2 Regulatory monitoring (7 jurisdictions) | **Done** — readers verified against live pages captured on the user's PC (12 Dec 2026, 1.5.1); 3 authorities partly/fully unavailable by publisher choice, covered in 1.6.0 by I-SCAN, ESMA and manual import | See Phase 2 below |
| 3 Worldwide company lookup | Backlog | |
| 4 Calendar, assignments, dashboard | Backlog | |
| 5 Screening, risk, periodic reviews | Backlog | |
| 6 Licences, cross-border, marketing | Backlog | |
| 7 Transaction & trading monitoring | Backlog | |
| 8 Compliance assistant | Backlog | |

## Phase 1 — OFAC news and team inbox (AML Intelligence 1.4.0)

### Capability status

| Capability | Status |
|---|---|
| OFAC Recent Actions connector (HTML page; RSS retired by OFAC on 31 Jan 2025) | Source verified on the official site · parser fixture-tested · **live-verified on the user's PC** (12 Dec 2026, 20:27, version 1.4.1: notices read and saved) |
| Federal Register API connector (OFAC documents) | Source and API structure verified on the official site · **fixture-tested** · live fetch not verified here |
| Source catalogue with health, freshness, last attempt / success / error | Fixture-tested + UI checked |
| Scheduled refresh (in-app, while open; never offline) and manual refresh | Fixture-tested |
| Timeouts, retries with back-off, size limit, host allow-list, redirect validation | Unit-tested |
| De-duplication, version history, renewed review on amendment, historical first import | Acceptance-tested |
| Inbox views, personal read state, filters, assignment, comments, evidence, closure with reviewer PIN | Tested + UI checked end to end |
| Entity configuration (empty by default) and unconfirmed applicability | Tested + UI checked |
| Separation from screening | Tested (no screening table, list cache or case changes) |

### Changed / added files

* `backend/aml_intel/news/` — `catalogue.py`, `fetch.py`, `parsers.py`, `service.py`, `__init__.py` (new)
* `backend/aml_intel/storage/db.py` — migration v3 (additive `news_*` tables + append-only triggers)
* `backend/aml_intel/api/app.py` — `/api/news/*` endpoints, optional scheduler; `backend/launcher.py` starts it
* `frontend/src/pages/News.tsx` (new), `App.tsx` (menu group *Regulatory change*), `pages/Dashboard.tsx` (news card), `styles.css`
* `tests/test_news.py`, `tests/news_fixtures.py` (synthetic, test-only)
* `docs/PHASE0_ASSESSMENT.md`, `PROGRESS.md`, `RELEASE_NOTES.md`, `docs/USER_GUIDE.md`

### Configuration names (no secrets)

Setting `news` → `enabled`, `auto_refresh` · `news_entities` · `news_team` · table `news_sources` → `enabled`, `interval_minutes`.
Reviewers are the existing supervisors (`supervisors` setting, PBKDF2 PINs).

### Verified sources

* https://ofac.treasury.gov/recent-actions — official categories: Sanctions List Updates, General Licenses, Regulations and Guidance, Enforcement Actions, Miscellaneous. Pagination `?page=N` (zero-based).
* https://www.federalregister.gov/api/v1/documents.json?conditions[agencies][]=foreign-assets-control-office — documented API, agency slug confirmed.

### Tests

`python -m pytest -q` → **197 passed, 6 subtests passed** (on cryptography 51.0.1; news + services tests also pass on 50.0.1) (baseline before Phase 1: 163 passed). Phase 1 only: `python -m pytest -q tests/test_news.py` → 34 passed.

Acceptance (brief): duplicate import → one item; amended notice → one item, two versions, review renewed (`test_same_notice_twice_then_amended…`);
outage → last data kept and "Failing" shown (`test_outage_keeps_last_data_and_is_visible`); existing screening tests pass.

### Manual verification on the PC

1. Start the app → *Regulatory change → Source Catalogue → Check now* on both sources. Expect "Fresh" and items stored (first import = historical).
2. *OFAC News & Inbox → Historical* → open an item → *Open original* must open the same notice on ofac.treasury.gov.
3. Next day (or after OFAC publishes), new notices appear under *New since my last review*.
4. Add a supervisor under *Security*; propose closure on an item; approve as the supervisor with the PIN.

### Outstanding dependencies / limits

* Multi-user authentication does not exist (single workstation; OS user = analyst; reviewers sign with PINs).
* OFAC page layout changes would make the source "Failing" (data kept) until the parser is updated.
* E-mail alerts are out of scope (in-app only).

### Rollback

Close the app → restore `aml_intelligence.pre-migration-v2.sqlite3` over `aml_intelligence.sqlite3` in the data folder → reinstall 1.3.1.
Or keep 1.4.0 and switch news off in *Source Catalogue → Settings*.

### Walkthrough for a compliance analyst

1. Open **OFAC News & Inbox**. *New since my last review* lists what OFAC published that you have not read.
2. Click an item: what changed (sections, or a line-by-line comparison if amended), why it may matter, suggested action, link to the original.
3. **Assign** it (owner + internal due date), add comments and evidence (files are encrypted).
4. **Propose closure** with an outcome and reason. A reviewer (supervisor) approves with their PIN — never the same person.
5. If OFAC changes the notice later, it comes back with "Amended — review renewed" and the differences highlighted.


## Phase 2 — Regulatory monitoring across seven jurisdictions (AML Intelligence 1.5.0)

### Authorities and channels (identity, remit and channels checked on primary sources, 12 Dec 2026)

| Authority | Jurisdiction | Remit (as stated by the authority) | Integrated channels | Manual | How the addresses were verified |
|---|---|---|---|---|---|
| CySEC | Cyprus | Supervisor of the investment services market and securities transactions | Announcements, Warnings (HTML) | Register of regulated entities | Search results on the official domain — the site refuses automated readers from the build environment; **may be Unavailable (robots.txt)** |
| BVI FSC | British Virgin Islands | Single regulatory authority for financial services in/from the BVI | Press releases, Enforcement actions, Consultative documents, Industry updates, Public statements, Guidance (HTML) | Regulated entities | Authority’s own navigation |
| FSC Belize | Belize | Statutory body under the FSC Act No. 8 of 2023 | Official RSS feed with publisher categories | Licensees / registers | Feed read on the official site — note the official domain is **belizefsc.org.bz** |
| FSC Mauritius | Mauritius | Integrated regulator for non-bank financial services and global business | Communiqués, Circular letters, Consultation papers, Enforcement actions, Investor alerts, Revoked/suspended licences (HTML) | Online public register (OPR) | Authority’s own navigation |
| FSA Seychelles | Seychelles | Non-bank financial services regulator | Regulatory updates, Press releases, Regulatory enforcements, Industry consultation, Circulars, Guidelines (HTML) | Regulated entities | Authority’s own navigation |
| CMA Kenya | Kenya | Capital markets regulator (incl. online forex brokers) | Official RSS feed (press releases), Public notices, Draft regulations, Enforcement (HTML) | List of licensees | Feed and navigation on the official site |
| FSCA | South Africa | Market conduct regulator of financial institutions | Latest news, Enforcement actions, Documents for consultation, Supervisory information (HTML) | FSP / entity search | Authority’s own navigation |

Each channel shows one of: *Integrated — live-verified on this computer* · *Integrated — not yet verified* · *Unavailable* (e.g. robots.txt disallows) · *Failing* (last data kept) · *Switched off*. Registers are *Manual* links only.

### Capability status

| Capability | Status |
|---|---|
| Generic readers: RSS/Atom (DTD refused), HTML listings (row-aware date matching; menus/headers/footers ignored) | Fixture-tested |
| robots.txt compliance (RFC 9309) for every source incl. OFAC | Unit/fixture-tested — live behaviour per site to be confirmed with *Coverage → Check all now* |
| Document types + binding status; consultation never binding | Acceptance-tested |
| Dates: published / effective / consultation closes / compliance deadline / retrieved — separate; only from explicit wording, with quote and page; never inferred; consultation dates shown only as *proposed* | Acceptance-tested |
| Topic tags (11), references, watchlists (firms, themes) | Tested |
| Impact mapping to configured entities by regulator, jurisdiction, licence type, services, client types — with reasons; unconfirmed until a reviewer decides; *Applicability to confirm* view | Tested + UI checked |
| Editable first-match priority rules with visible reasons; reviewer override survives rule changes | Tested + UI checked |
| Corrected notice reopens assessment; earlier applicability decisions flagged “confirm again” | Acceptance-tested |
| Seven-authority coverage table with last successful check and Manual / Unavailable labels | Tested + UI checked |
| Live pages of each regulator channel | **Verified against real pages captured on the user's PC (12 Dec 2026)** — see the live-check table below. Final confirmation: *Coverage → Check all now* in 1.5.1 |

### Changed / added files (Phase 2)

`backend/aml_intel/news/authorities.py` (new), `news/enrich.py` (new), `news/catalogue.py`, `news/fetch.py` (robots.txt, PDFs), `news/parsers.py`, `news/service.py`,
`storage/db.py` (migration v4, additive), `api/app.py`, `config.py` · `frontend/src/pages/News.tsx`, `App.tsx`, `pages/Dashboard.tsx`, `styles.css` ·
`tests/test_regulators.py`, `tests/regulator_fixtures.py` (synthetic), `tests/test_news.py`, `tests/news_fixtures.py` · `tools/probe_sources.py`, `PROBE_SOURCES.bat`.

### Configuration names (no secrets)

`news_priority_rules` (editable rules; empty = defaults) · `news_watchlists` · `news_entities` (now used for impact) · table `news_sources` per channel (`enabled`, `interval_minutes`; regulators default 6–24 h).

### Tests

`python -m pytest -q` → **224 passed, 6 subtests passed**. Phase 2 only: `python -m pytest -q tests/test_regulators.py` → 27 passed.
Acceptance (brief): coverage + last successful check per authority, manual/unavailable labelled (`test_coverage_shows_last_success_and_labels_unavailable_and_manual`);
consultation never binding (`test_a_consultation_is_never_binding`, `test_consultation_from_feed_is_not_binding_and_unknown_deadline_stays_blank`);
unknown deadline stays blank (same test, plus `test_dates_only_from_explicit_wording_with_quote`); corrected notice reopens assessment (`test_corrected_notice_reopens_assessment`).

### Manual verification on the PC

1. *Source Catalogue → Coverage → Check all now*. Wait a few minutes; expand each authority. Expected: most channels *live*; any *Unavailable / Failing* shows the publisher’s reason.
2. Optional diagnostics: double-click `PROBE_SOURCES.bat` and tell Claude — the saved pages let the readers be tuned for any failing channel.
3. *Our entities*: enter each licensed entity with its regulator (e.g. “CySEC”), licence type, services, client types. Then *Regulators News → Applicability to confirm*, or choose the entity in *Check one of our entities*.
4. Open a consultation: it must show *Proposal — not binding* and blank effective date / deadline.

### Rollback

Close the app → restore `aml_intelligence.pre-migration-v3.sqlite3` → reinstall 1.4.1. Or switch individual channels off in *Channels*.

### Walkthrough for a compliance analyst (Phase 2)

1. **OFAC Sanctions News** and **Regulators News** are separate menu tabs. In *Regulators News* use **Check a regulator** (status, channels, manual links, Check now) and **Check one of our entities**. Filter by channel, type, topic, watchlist.
2. Each item shows the document type and whether it is binding, the reference, tags, and every date with the sentence it came from (and page).
3. **Applicability to confirm** lists items that may affect one of our entities, with the reasons. A reviewer confirms *Applies* / *Does not apply* with their PIN.
4. Priority comes from editable rules (*Source Catalogue → Priority rules*); the matching rule is shown on the item. Reviewers can override with a reason.
5. If a regulator corrects a publication, it returns with the differences highlighted and earlier decisions flagged “confirm again”.


### Live check (PROBE_SOURCES on the user's PC, 12 Dec 2026) → 1.5.1

| Authority | Channel | Result on the real page | Status in 1.5.1 |
|---|---|---|---|
| CySEC | all | robots.txt: `User-agent: * Disallow: /` (only Googlebot/Bingbot allowed) | Unavailable — manual links |
| BVI FSC | Latest news | 15 items (press releases, industry circulars, consultations, legislation), ISO dates | Integrated |
| BVI FSC | Enforcement actions | 15 rows (firm — action, date) | Integrated |
| BVI FSC | Guidance | 15 PDFs with dates | Integrated |
| BVI FSC | Press releases / Consultative docs / Industry updates / Public statements | Cloudflare “Just a moment…” browser check | Covered by *Latest news*; public statements unavailable (manual link) |
| FSC Belize | RSS feed | 10 items with categories | Integrated |
| FSC Mauritius | all | Imperva/Incapsula “Request unsuccessful” block | Unavailable — manual links |
| FSA Seychelles | Regulatory updates, Press releases, Consultation, Circulars, Guidelines | 10 / 3 / 4 / 60 / 40 items | Integrated (library documents have no individual date → “not stated”) |
| FSA Seychelles | Regulatory enforcements | menu page, no list | Removed (actions published as press releases / regulatory updates) |
| CMA Kenya | RSS feed | control character in the feed → repaired; 10 items | Integrated |
| CMA Kenya | Public notices, Draft regulations | 6 / 12 files, dd-mm-yyyy dates | Integrated |
| CMA Kenya | Enforcement page | fixed documents only (manual, forms) | Removed |
| FSCA | Press releases | 60 newest rows, date in title | Integrated |
| FSCA | Documents for consultation | 150 rows | Integrated |
| FSCA | Enforcement actions, Supervisory information | lists load with JavaScript | Manual links |

robots.txt of every integrated site allows the URLs used (checked with the application’s own user agent).

### 1.6.0 — lawful alternatives for refused websites
| Route | What it covers | How it is read | Status |
|---|---|---|---|
| IOSCO I-SCAN | Warnings submitted by CySEC, FSC Mauritius and the other five regulators | Sitemap + individual warning pages only (iosco.org robots.txt disallows `/i-scan/?` listings and CSV export but allows `/i-scan/?id=`); new warnings only, reading position kept between checks | Built and tested with fictional pages; not yet run on the PC |
| ESMA sanctions register | Sanctions CySEC reported to ESMA | Documented Solr interface `esma_registers_sanctions` (fields `sn_*`, ESMA helpApp); value format for Cyprus not documented → ordered query alternatives + client-side filter; no Cyprus record = *Failing*, never clean | Built and tested; not yet run on the PC |
| ESMA investment firms register | Cyprus authorisations withdrawn | Documented core `esma_registers_upreg` (fields `ae_*`) | Built and tested; not yet run on the PC |
| Manual import | Anything a person can open: announcements, circulars, decisions, newsletters | Upload or drop folder; .html / .mhtml / .pdf / .eml, 25 MB, text only, original kept as evidence | Built and tested |

Also in 1.6.0: robots.txt is now evaluated per RFC 9309 (longest match, `*` and `$`), and Cloudflare’s passive script on ordinary pages is no longer mistaken for a browser check.



---

# Screening platform brief (web version, new screening, registries, AI analyst)

| Stage | Status |
|---|---|
| 0 Plan | Superseded — the user moved directly to Stage 1 (source/key overview is in `.env.example` and docs/DEPLOYMENT.md) |
| 1 Web version + AML_Quick_Search.html | **Done (1.7.0)** — see below |
| UBO Check (user request, before Stage 2) | **Done (1.8.0)** — separate from company screening; see RELEASE_NOTES |
| 2 New Screening without a PDF (individual, company, bulk) | Not started — UBO is now covered by the separate UBO Check |
| 3 Company registry / UBO (all countries) | Not started — registry directory started (`backend/aml_intel/data/registries.json`: 42 verified, 4 to verify) |
| 4 AI Analyst panel (OpenAI + Anthropic) | Not started |
| 5 Finish (Sources & API keys page, limitations page, final zip) | Not started |

## Stage 1 — what works
- Browser sign-in, roles, MFA, session timeout, CSRF, HTTPS enforcement and audit with IP. Tested in tests/test_web.py and in a real Chromium browser against `web_server.py`.
- Acceptance A, run in a browser: sign in → load demo case → Sanctions → disclosure screen → run → PDF report downloaded (4 pages, “generated by ana”). In this test workspace the official lists could not be downloaded, so the run correctly showed **INCOMPLETE**.
- Acceptance B: AML_Quick_Search.html opened from disk; every one of 104 engine links checked for the right host, parameter and quoted name; registry card for Cyprus, Delaware, UK (pre-filled) and BVI; Tonga shows “not verified”. No network request from the page itself.
- Server runtime checked without Docker: key-file handling, wrong-key refusal, HTTPS-via-proxy, Secure/HttpOnly/SameSite cookie, HSTS.

## Stage 1 — not verified / limits
- The Docker image was **not built here**: Docker Hub is blocked in this workspace. `docker compose config` validates for both profiles. Build it on the laptop or server (docs/DEPLOYMENT.md).
- New Screening, Company Registry/UBO, the ChatGPT + Claude AI panel and the Sources & API keys page are Stages 2–5 and not built yet.
- No single sign-on (SAML/OIDC); put the app behind the company’s identity proxy if needed.
- Quick Search keyword translations need review by native speakers. Registry addresses outside the 46 listed are not given.
