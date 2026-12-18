## 2.5.1 - Desktop connection and case recovery

- Fixed desktop and demo launchers so Windows can find the bundled Python runtime even when another batch file calls them from a different folder.
- Repeated desktop starts share one service per data folder. Browser process handoff no longer ends a session. The service waits for the last application window to disconnect and for active jobs to finish.
- An interrupted new case save can be retried on the same form. An authenticated submission key prevents a repeated save creating a second case, including after an explicit duplicate override.
- Duplicate checks recognise equivalent date formats and matching document numbers. Reopening an existing case does not silently attach new files or change the profile.
- Connection warnings explain recovery and distinguish a saved case from a failed follow-up check.

## 2.5.0 - Evidence and case resolution

- Matches and focused exports show potential and confirmed identities. Other checks retains name-only leads, incomplete checks and discrepancies.
- Added optional encrypted identity files, multilingual local OCR, optional local model suggestions, manual photo comparison and retention review.
- Added evidence grades, family and employment comparisons, event chronology, customer research and supporting source links.
- Added reviewer verification, policy-controlled exclusions, rechecks, reopening and encrypted evidence history. The default policy makes no automatic exclusions.
- Exports include agreement and contradictory evidence, supporting sources, next actions and coverage limitations.
- Existing cases and decisions stay in place. The database creates two additional tables when first opened. Preserve your usual database and encryption keys when backing up.

# 2.4.0 – Review large reports

- Existing cases get a ranked shortlist and grouped checks on opening. Large cases open in a table with source links.
- Bridger parsing now separates adjacent records, checks table ownership and recognises unpunctuated aliases and occupations. Older imports get a read-only comparison of recovered lines. Ambiguous boundaries remain flagged.
- Added reference-linked birth date checks, documented group follow-up, individually selected verified exclusions, approval checks and audit events. Decisions and corrections are retained.
- Positive-only and shortlist exports keep the unresolved case count. Missing identifiers and provider scores cannot trigger a clearance.
- Fixed partial and differing provider name comparisons and misleading name-check text.

# 2.3.0 · Guided screening

- My work, a searchable tool directory and a case progress strip replace the long default menu.
- Match review separates possible and confirmed identities from follow-up and exclusions. Source pages open on demand. Draft writes are ordered by record.
- A positive decision needs supporting references. Required approvals and unresolved evidence stay visible. Profile and evidence corrections preserve the previous decision and require a new review.
- Reports identify outstanding work, limited selections, approval status, analyst references and follow-up. Excel exports store imported text as literal values.
- Isolated training includes a single-record exercise and a four-record case. Reopening the demo preserves work.
- FSCA listing extraction, FINMA verified downloads and visibility of restricted manual sources have been updated.

# AML Intelligence — Release notes

## 2.2.0 — Team pilot

**Reliability**. Screening now considers spacing, short names, initials and fuzzy variations across aliases without the old three-character prefix restriction. A failed refresh or expired cache leaves coverage incomplete. Monitoring uses each source’s most recent successful baseline. Only identical import rows share results. Earlier false-positive decisions require individual review when key details change or approval is outstanding. FATF imports and refreshes reject unexplained disappearances before writing changes.

**Team workflow**. Find a case, owner or tool with Ctrl+K. The local Guide covers the five steps from opening a case to recording a decision. Web drafts and job results are separated by signed-in username. Assignment and decision forms check for conflicting updates. The queue reads the latest decision for each active hit. Time comparisons use average elapsed minutes, skip reopened work and exclude demos.

**Ask GPT**. General questions use the OpenAI Responses API. Every send requires confirmation. No case is automatically attached. Requests use the existing server-side credentials, authorisation and estimated team budget. The guide remains available offline.

**Upgrade**. Schema 10 adds team drafts and query indexes. Close older installations and back up first. Previous web drafts without an identifiable owner are retained in the legacy table and are unavailable to web users. Finish drafts before upgrading. Existing clearances without customer fingerprints require new review. See docs/TEAM_PILOT.md.

## 2.1.0 — FATF Monitoring

A new **FATF Monitoring** section (in the menu under Updates), with official FATF information and the application's own
scores always shown apart.

- **Daily check of official FATF sources.** The application reads the FATF page *High-risk and other monitored jurisdictions*, follows it to the latest
  *Jurisdictions under Increased Monitoring* (grey list) and *High-Risk Jurisdictions subject to a Call for Action* (black list) statements, and reads
  FATF's publications page. Only www.fatf-gafi.org is contacted; robots.txt is obeyed. Checks run once a day while the application is open
  (retry after 2 hours if a check fails), on demand with *Check FATF now*, or without opening the application with `CHECK_FATF_DAILY.bat`
  (which can create a Windows scheduled task).
- **Four sub-sections**: *Guidance & Publications*, *Grey List*, *Black List* (with the measures FATF calls for: countermeasures or enhanced due
  diligence), and *Country Risk Scores*. Plus a *Daily summary* and the *Methodology*.
- **Each change** shows the country, FATF's publication date, the date of the check (always separate), a summary, the official source link and the
  impact on the country's score (before → after). Removals that a statement names are recorded with FATF's date.
- **Country risk score (0–100, higher = higher risk)** — the application's own, versioned methodology (1.0), clearly labelled *App score — not FATF*.
  FATF publishes listing decisions, not numeric scores. Every country starts at a baseline of 20 so that missing information never looks low risk;
  black list +60 (countermeasures) / +50 (enhanced due diligence), grey list +30, removed within the last 12 months +10; team-entered factors
  (EU high-risk third-country list, sanctions programmes, a documented team adjustment) each need a source and a date. A score is shown as
  *Not fully assessed* while any team factor is missing or out of date, or FATF has not been verified in the last 7 days — a country that is not
  on a FATF list is never shown as low risk by default. Each score keeps its previous value and an explanation of every change.
- **Daily summary**: new publications, listing changes and score changes, or *"No new FATF updates found today."* If no check succeeded, the summary
  says the result is unknown — a failed check never looks like "no updates". *Copy text* gives a plain-text version.
- **Fully automatic even when fatf-gafi.org blocks automated access.** The FATF website answers automated requests with an anti-bot browser
  check, which the application never gets around. The daily check then reads FinCEN's (U.S. Treasury) news release on the FATF plenary —
  published the same day — and applies the additions, removals and black-list measures it reports, with FATF's decision date and the
  FinCEN release as the source. Nothing is updated from a release that cannot be read with confidence (an unrecognised country name, no
  decision date). The first time, the application starts from the FATF statements of 30 October 2026, read on fatf-gafi.org on
  14 December 2026 and labelled as such. A warning appears if the newest statement on record is more than 150 days old (a later plenary may
  be missing). FATF guidance and reports cannot be collected automatically while fatf-gafi.org blocks automated access.
- **Optional**: *Import saved pages* — open the two FATF statements in your browser, save them (Ctrl+S, or the PDF) and choose both files. Each file is
  checked to be a FATF statement saved from www.fatf-gafi.org; an older statement never replaces a newer one; the verification is recorded as
  "Saved FATF page imported by …". *Add saved publication* does the same for guidance and reports. After a browser check the automatic
  check waits a day before trying again.
- **Mutual Evaluation Ratings** (new tab): reads FATF's *consolidated assessment ratings (2022 Methodology)* Excel file — each jurisdiction's
  report (MER/FUR, date, assessment body), 11 effectiveness ratings and 40 technical compliance ratings. FATF's robots.txt closes the folder the
  file is in to programs, so the application never downloads it: download it in your browser and the application picks it up from the Downloads
  folder by itself (every minute while open, and in the daily FATF task), or upload it. Every version is kept. Each new version is compared
  with the previous one: **important notices** for downgrades (especially to Low effectiveness or Non-compliant, or on key recommendations
  such as R.10 customer due diligence, R.12 PEPs, R.24/R.25 beneficial ownership), new reports, new and removed jurisdictions, and upgrades.
  A **weakness index** (0–100, the application's calculation — not a FATF score) adds up to +20 points to the country risk score
  (methodology 1.1). An older FATF version never replaces a newer one; a file that is not FATF's layout is refused. Database schema 9.
- **Safe on layout changes**: if a FATF page cannot be read or no jurisdictions are recognised, nothing is changed and the check is shown as failed.
- Team factors are entered by a Reviewer or Admin (web version) and recorded in the audit trail; audit entries hold country codes and counts only.
- Database schema 8 (FATF tables; public information only).

## 2.0.0 — Focused version: faster case decisions and all updates in one place

Built from the team's brief: help resolve complex compliance cases faster by making the relevant information clear and easy
to find, and bring sanctions and regulatory updates together with links to the official sources. Final decisions stay with the team.

**Simple by default**
- A focused menu of 11 items: My work · New case · Cases · the open case (overview, screening reports, review hits, sanctions check) · Updates · Sources & coverage · Audit trail · Settings. Every other feature is kept but hidden (Settings → *Show all features*).

**Cases (Phase A)**
- **General report reader first.** Every PDF is read by the general reader (customer details, each listed person, page links). The Bridger, World-Check and WorldCompliance readers are used only when a report exactly matches that layout, and each can be switched off (Settings → *Report formats*). A recognised report whose reader is off is read by the general reader, with a warning.
- **Decision helper on every hit**: the suggested outcome (labelled as the application's suggestion for review, never a decision), *what decides it* (each detail with its result; decisive identifiers marked), *missing to settle it* (customer side → KYC file; listed side → sources) and *where to look* (the hit's own source links, and Quick Search). *Use as starting point* only pre-selects the outcome in the decision form.
- **Analyst checks** for photograph and context (structure from the open-source *kyc-analyst* project's false-positive assessment), stored with the decision.
- **Case summary**: details compared, findings and sources with links, provider-result issues, reasoning, the suggested outcome and the analyst's decision, open points and time to decision. *Copy text* (to paste into another system) and *Download PDF* (fixed layout with a sign-off block for analyst and reviewer). Layout can be changed once the case-note format is confirmed.
- **Time to decision**: clock time from opening a case to its last hit decision, per week and for the last 30 days (demo cases excluded), on My work. Enter your own pre-application average in Settings to compare. No savings are claimed — the figure is measured.

**Updates (Phase B)**
- **One Updates page** for sanctions and regulators, filtered by jurisdiction, authority, sanctions change (additions / amendments / removals), type, topic and date. Every update links to its official source.
- **UN, EU, UK and OFAC sanctions changes**, worked out exactly by comparing each official download of the consolidated list with the previous one (by reference number). The first download sets the starting point.
- **New listings checked against open cases**: if an added or amended listing has the same or a partly matching name as a customer in an open case, the update is marked *Critical*, names the case, and appears at the top of My work. Name only — never a confirmed match. Nothing about customers is stored with the update except the case reference.
- **Sources & coverage**: every authority with its jurisdiction, channels, whether each is read automatically or checked by hand, and the last successful check; filter by jurisdiction.

**More regulators (Phase C)**
- **Add a source without code** (Sources & coverage → *Add a source*, administrators): an official RSS/Atom feed for any authority (existing or new, with its jurisdiction) is tested at once and then read automatically; or an official page is listed for a person to check by hand. Only https; robots.txt is obeyed; internal network addresses are refused.
- **First batch added**, each feed opened and read on 14 Dec 2026: FCA news (UK), SEC press releases (US), OFSI activity on GOV.UK (UK sanctions guidance, general licences, penalties), FINMA news and FINMA sanctions notices (Switzerland). Together with UN, EU and UK FCDO list changes, the Updates page covers 15 authorities. Sources show *not yet verified* until the application has read them on your computer.

**Technical**
- New: `casesummary.py`, `screening/listdiff.py`; list-change source kind; sources and links stored in the database settings; `/api/cases/{id}/summary(.pdf)`, `/api/metrics/time`, `/api/report-formats`, `/api/news/custom`.
- Tests: 291 passed (8 new), plus the browser tests at three screen sizes. The live feeds and list downloads cannot be reached from the build environment; they were tested with fictional copies in the official formats.
- Ideas credited: *kyc-analyst* by Vyayasan (MIT licence) — structured false-positive factors, fixed report layout with sign-off, sanctions-update triggers. No code was copied (the project contains written instructions, not program code), and its "CLEAR" verdicts were not adopted: this application never declares anyone clear.

## 1.9.0 — Team work, cleared-hit memory, task-based design, engineering foundations

Changes chosen from three points of view: an experienced compliance officer, the head of development and the designer.

**For the compliance team**
- **Cleared hits are remembered.** When an analyst records *False Positive* for a listed record, the next alert on the same listed record for the same customer shows *Cleared before*: who cleared it, when, in which case and why, and whether the listed record has changed since (name, aliases, date of birth, nationality, ID, sources and other identifying details). If nothing changed, the analyst can record *False Positive* with one click, re-using the earlier reasons; it is saved as their own decision, with a reference to the earlier one, and still goes through the review policy. If the record changed, the earlier clearance cannot be re-used and the changed details are listed. Nothing is ever closed automatically. A reviewer can stop a clearance being offered (with a reason, kept encrypted).
- **Team queue.** Every case has an **owner** (the person who opened it, changeable) and an optional **internal target date** (Settings → *Internal target for working a new case*; not a legal deadline). **Cases** filters by Mine / Unassigned; unassigned work can be taken from **My work**.
- **Risk-based review** (Security & review policy): every decision on a **high-risk** customer goes to a supervisor; the selected serious outcomes go to a supervisor for everyone; **false positives on other customers are sampled** at a set rate (default 10 %). The reason a decision went to review is shown with it and recorded in the audit trail. The **customer risk level** is set per case by a reviewer, with a reason.
- **Customer register.** Import the back office's customer list (CSV or Excel: account number and name, plus date of birth, nationality, country, occupation, employer, address, ID number, customer type and risk rating when present). Load a customer into **New investigation** by account number. When a provider report carries an account ID that is in the register, the app offers the register's KYC data, which usually settles a year-only date-of-birth match, and warns when the register and the report disagree.

**Design**
- **My work** is the new start page: everything waiting for you, most urgent first, each line with its status and a button for the next step; plus a team panel (cases, hits and missed targets per person).
- **Menu organised by task**: My work · Customers & cases · the open case (its tools appear only when a case is open, under its reference) · Regulatory change · Oversight · Administration.
- **One status system** everywhere: grey *not started*, blue *in progress*, amber *needs you*, red *risk / overdue*, green *done by a person*, always with a word and an icon.
- **Next step** line at the top of every case. *Cleared before* panel at the top of the Match Review Center.
- **Version banner** when the server runs a different version from the open page, with a *Reload* button.

**Engineering**
- **Git and CI**: `.gitignore` (data, keys, builds and videos never committed), `SETUP_GIT.bat` (one-click local version control), and `.github/workflows/ci.yml` running the release gate on Linux, the test suite on **Windows**, and a vulnerability audit of the Python and npm packages (both clean at release).
- **Locked dependencies**: `requirements.lock` (30 exact versions, Windows and Linux); the installer, Docker image and `INSTALL_WINDOWS.bat` install from it.
- **Release gate** `tools/release_check.py`: version consistency, privacy scan, no placeholder code, complete migrations, built interface matches, lock file complete, type-check and build, full tests.
- **Privacy scan without the data**: `tools/privacy_scan.py` stores only fingerprints of the real details it looks for. It found that the installer build script contained those details in plain text; that is fixed.
- **Old interface files are removed at start-up** (only unused `index-*.js/css` files in the application's own folder).
- Database schema 7 (additive; existing data kept, automatic backup before migration). Fingerprints (HMAC) for look-ups; names, dates and account numbers only in encrypted columns; audit records hold no personal data.
- Tests: 283 passed (11 new), plus the browser tests at three screen sizes.

## 1.8.1 (Windows installer)
- **Windows installer** `AML_Intelligence_Setup_1.8.1.exe` and **portable ZIP**, built with NSIS. Both include a private Python 3.12 (conda-forge build, Microsoft C++ runtime included) and the official Windows wheels of every dependency, so nothing else needs to be installed. The installer is per-user (no admin rights) and adds Start-menu and desktop shortcuts, the web version, Quick Search, the User Guide (HTML), an uninstaller and an *Apps & features* entry. Uninstalling asks before deleting data (default: keep).
- Build check: all 132 Windows binaries in the bundle were checked for their library dependencies — each is in the bundle or part of Windows 10/11. Real-data scan of the bundle is part of the build.
- Not run on Windows in this build environment (Windows programs cannot run here). Test-install on a Windows PC before distributing.

## 1.8.1 — UBO Check: find the company by its name only
- **Find by name** in the UBO Check company form: type only the company name. After the disclosure screen (company name only), the app searches the Companies House company search (UK, free key) and the GLEIF LEI index (worldwide, companies with an LEI; no key). Results are ranked by name similarity; **Use this** fills in country, registration number and LEI.
- A new UBO check now shows **Next steps** with a button for each (Find by name → Check the register → Add owner → Screen owners → Research) instead of a bare INCOMPLETE warning; completed steps are ticked off. The check still says INCOMPLETE until all are done.
- Registration number, country and LEI remain optional. The register card tells you when the country or UK number is missing and points to **Find by name**.
- Audit: sources, result count and a fingerprint of the searched name (not the name).
- Tests: 272 passed (2 new). The live Companies House and GLEIF searches could not be reached from this workspace; they were tested with fixtures in the shape of the official APIs.

## 1.8.0 — UBO Check (separate from company screening)
- New menu item **UBO Check** with its own records (`UBO-YYYY-nnnnn`), its own PDF report and its own audit entries. Company screening is unchanged; a UBO check can optionally be linked to a company case and import that case's listed owners.
- **Declared owners**: people and companies, share, voting rights, other control, holds-through (layers), date of birth, nationality and source. Cycles are refused.
- **Public register** (official APIs only):
  - UK Companies House "persons with significant control": free key, kept on the server; company layers in the UK followed up to 4 levels; ceased owners ignored; register statements shown.
  - GLEIF direct and ultimate parents: no key; labelled as accounting consolidation, not beneficial ownership.
  - Other countries: one-click manual registry search from the verified registry directory, plus manual entry of owners found there, with source.
- **Comparison**: Matches / Differs (date of birth, nationality, share) / Declared only / On the register only / Not visible on the register (behind a foreign layer).
- **Effective ownership** through layers, as ranges where registers give bands. **Threshold** 25 %, 10 % or any value: UBO, possibly UBO, UBO by control, share unknown, below threshold.
- **Screening of each owner**:
  - sanctions lists for people and companies, matched locally, lists downloaded once per run
  - PEP and adverse media for people, names only, after the disclosure
  - every finding carries source, link, date retrieved, snippet and an analyst status
- **Review and sign-off**: owner-level review; sign-off blocked while any sanctions finding is open; signed-off checks are locked; re-open requires a reason and keeps the history.
- **INCOMPLETE** whenever a register, list, research source or company layer was not checked. Never "clear".
- **Disclosure screens** for the register (company number / LEI only), sanctions (nothing personal) and research (people's names only). The demo sends nothing.
- **Audit trail**: identifiers, counts and sources only — no names. The **Quick Search** audit entry also now stores a fingerprint of the searched name instead of the name (1.7.1 stored the name).
- **API Management → Company registers**: field for the free Companies House key (or `COMPANIES_HOUSE_API_KEY` on a server).
- **Fictional demo** covering every outcome (SIMULATED register and sanctions hit).
- Tests: 270 passed (10 new UBO tests, with recorded-shape fixtures of the Companies House and GLEIF APIs).
- Not tested against the live Companies House and GLEIF services from this workspace (network blocked here). It needs your free key on your PC.

## 1.7.1 — Quick Search inside the application
- New menu item **Quick Search (manual)** (under Active Cases), in both the web and desktop versions. It is the same page as AML_Quick_Search.html, so everything is in one place.
- **Use active case** fills in the name, date of birth (individuals) and country from the selected case.
- Each search the analyst opens is written to the audit trail as `manual_search.opened`: user, time, IP, site, the search address, and the case when one is linked. The standalone file still saves nothing.
- The embedded page is served with its own policy (`connect-src 'none'`, `frame-ancestors 'self'`): it cannot contact any server; searches open in new tabs from the analyst's browser.
- Tests: 260 passed.

## 1.7.0 — Stage 1: web version and AML Quick Search

**Web version (any browser, no installation on the analyst's computer)** — same React interface, served by the FastAPI backend in `AML_MODE=web`; the desktop version is unchanged (`START_AML.bat`).
- Accounts with roles **Analyst / Reviewer / Admin**. Endpoint permissions are enforced on the server (Reviewer: four-eyes approvals and audit trail; Admin: users, settings, API keys, security, diagnostics).
- Passwords stored as scrypt hashes, with a policy of 12+ characters that must not contain the username. Five failures lock the account for 15 minutes, and unknown users get the same answer and timing as wrong passwords.
- **MFA**: TOTP from any authenticator app (QR code generated on the server). Each code works only once. MFA can be required for everyone (`AML_REQUIRE_MFA=true`).
- **Sessions**: HttpOnly, SameSite=Strict cookie (Secure over HTTPS), with a CSRF token on every change. They end after 30 minutes idle or 12 hours absolute (configurable). Temporary passwords must be changed at first sign-in.
- **HTTPS**: plain HTTP is refused except on localhost. HSTS is sent, and the client IP and HTTPS status are trusted only from configured proxies.
- **Audit log with IP**: the IP joins the tamper-evident hash chain; older records still verify. Jobs keep the signed-in user. Sign-ins, failures, lockouts, user changes and refused actions are logged.
- **Disclosure screen before every external request** (research, AI review, source articles, Criteria Check web/AI, sanctions list downloads, bulk). The server lists the exact values and hosts. The request runs only with a single-use confirmation, valid 10 minutes and bound to the same user and parameters. The confirmation is audited with destinations, field names and a SHA-256 of the values.
- API keys can come from server environment variables (`OPENAI_API_KEY`, `OPENSANCTIONS_API_KEY`, …); they never reach the browser.
- Server data key from a secret file (`AML_DATA_KEY_FILE`), outside the data volume. A wrong key is refused at start-up.
- **Users & Access** page (Admin): add users, change roles, reset passwords or MFA, unlock, deactivate, and see active sessions with IP addresses.
- Tablet layout: slide-in menu, scrollable tables, full-width dialogs.
- **Deployment**: `Dockerfile` (non-root, read-only, Tesseract included), `docker-compose.yml` (app plus Caddy automatic HTTPS under the `https` profile), `.env.example` (every key, where to get it, free or paid), `START_WEB.bat` (Windows laptop, first-run Admin creation), `python -m aml_intel.admin` (users, key generation), and **docs/DEPLOYMENT.md** covering laptop, test host and EU production.
- Fixed: channels that never worked because of a network error are now labelled *failing*, not *unavailable (publisher refuses)*.

**AML_Quick_Search.html** — a standalone single file: double-click, no server, nothing saved, nothing loaded from the internet (Content-Security-Policy `default-src 'none'`).
- Searches built on eight engines: Google, Bing, DuckDuckGo, Yahoo, Yandex, Baidu, Startpage and Qwant.
- Topics: name, financial crime, arrests/charges/fines, PEP or ownership, and sanctions.
- Languages: English plus the country language(s); 16 languages are available, and translations should be reviewed by a native speaker.
- Official sanctions search pages, OpenSanctions, GLEIF, ICIJ Offshore Leaks, OpenCorporates, IOSCO I-SCAN and the FCA register.
- Company registry for each of the 249 ISO countries plus Delaware, Wyoming and Nevada: 42 addresses verified (EU/EEA from the EU e-Justice portal; UK and Crown Dependencies; BVI, Cayman, Marshall Islands, Belize, Kenya, South Africa, Delaware, Wyoming) and 4 marked *to verify*. Other countries get no guessed address. The same data is in `backend/aml_intel/data/registries.json` for Stage 3.
- Rebuild with `python tools/build_quick_search.py`.

Tests: 259 passed (11 web-version tests including the acceptance flow, 3 quick-search tests including the link check).

## 1.6.0 — Lawful routes for CySEC, FSC Mauritius and other refused pages

CySEC’s robots.txt allows only search engines and FSC Mauritius sits behind an Imperva firewall, so the application cannot read their websites — and does not try to get around that. Instead:

- **IOSCO I-SCAN channel** (`iscan_warnings`): warnings submitted by our seven regulators, each filed under its own regulator. Reads only the I-SCAN sitemap and individual warning pages, which iosco.org’s robots.txt allows (the filtered listing and CSV export are disallowed and never used). New warnings only; the reading position advances only after items are saved; a page that fails is retried next time; updated warnings become amended versions; withdrawn warnings are skipped.
- **ESMA channels** (`esma_sanctions_cy`, `esma_withdrawals_cy`): CySEC sanctions reported to ESMA and Cyprus authorisations withdrawn, via ESMA’s documented machine-to-machine (Solr/JSON) interface. If no Cyprus record comes back the channel shows *Failing* with the reason — never an empty “clean” result.
- **Manual import**: per regulator, upload a saved page (.html/.mhtml), PDF or email (.eml) — or drop it into `news_import\<Regulator>` (opened with **OPEN_IMPORT_FOLDER.bat** or the *Open import folder* button). Listing pages import every publication using that regulator’s channel rules; single files become one publication with the original kept as evidence and full provenance (file, SHA-256, who, when, saved-from address, email sender). The regulator is recognised from official addresses in the file, or chosen by the folder/selector. Files are untrusted data: 25 MB limit, type checks, text only, nothing executed. Publication dates are never guessed (an email’s date is shown as the email date, not the publication date).
- **robots.txt per RFC 9309** (longest match wins, `*` and `$` supported) replaces Python’s built-in reader, which reads rules in order and ignores wildcards.
- **Fixed false browser-check alarm**: Cloudflare’s passive script on ordinary pages is no longer treated as a challenge; real challenge pages are still detected.
- Regulators tab: import box and import folder per regulator; channels shared by several regulators show their count per regulator; full publication text is shown (as received, never acted upon); manual channels are excluded from *Check now*, scheduling and failure alerts.
- PROBE_SOURCES now also captures I-SCAN and ESMA so they can be checked on this PC.
- Tests: 245 passed (16 new).

## 1.5.2 — Separate OFAC and Regulators tabs, regulator and entity dropdowns

- The menu now has two tabs: **OFAC Sanctions News** and **Regulators News**. Each has its own views, filters, counts and sidebar badge; *Check sources now* only checks that tab's sources.
- **Check a regulator** dropdown (Regulators News): every regulator with its count in the current view, total stored and coverage status. Choosing one shows its remit, status, last successful check, each channel's status, a *Check … now* button and the official pages to check by hand (e.g. CySEC, which does not allow automated reading).
- **Check one of our entities** dropdown: each licensed entity with open / to-confirm / applies counts; choosing one lists only the publications that may affect it.
- **Our entities**: the regulator is now chosen from a list (jurisdiction fills in automatically), with *Other* for a regulator outside the seven.
- Dashboard shows OFAC and the regulators on separate rows.
- API: `/news/items?scope=ofac|regulators`; the response adds `authority_counts` and `entity_summary`; `/news/overview` adds `counts_by_scope`.
- Tests: 229 passed (new scope/dropdown-count test).

## 1.5.1 — Regulator channels tuned to the live websites

Every regulator channel was checked against the real pages captured on the user's PC (PROBE_SOURCES, 12 Dec 2026):

- **Working (16 channels):** FSC Belize feed · CMA Kenya feed (a stray control character in the feed is now repaired),
  public notices and draft regulations (day-month-year dates) · BVI FSC latest news (press releases, industry circulars,
  consultations, legislation), enforcement actions and guidance · FSA Seychelles regulatory updates, press releases,
  industry consultation, circulars and guidelines · FSCA press releases (dates read from titles) and documents for consultation.
- **Unavailable — the publisher refuses automated reading (not bypassed; manual links provided):** CySEC (robots.txt allows
  search engines only) · FSC Mauritius (Imperva/Incapsula anti-bot block) · BVI FSC public statements (Cloudflare check).
- Anti-bot checks are detected and shown as *Unavailable — check manually* (re-checked daily), not as failures.
- Redirects to plain `http://` on an approved site are followed over `https://` only.
- Machine-readable dates on pages are used in preference to ambiguous ones (“11/12/2026” is never guessed).
- FSCA enforcement and supervisory-information pages load their lists with JavaScript; they are manual links (FSCA
  enforcement and warnings still arrive through its press releases). Kenya’s enforcement page holds only fixed documents
  and the Seychelles enforcement page has no list — both replaced by the channels that publish those actions.
- Failures are grouped into one banner with details; unavailable channels are listed separately with their manual links.

## 1.5.0 — Regulatory monitoring across seven jurisdictions (FOREX-COMPLIANCE Phase 2)

- **Seven regulators** added to the inbox next to OFAC: CySEC (Cyprus), BVI FSC, FSC Belize, FSC Mauritius, FSA Seychelles,
  CMA Kenya and FSCA (South Africa) — 29 official channels (feeds and publication pages) plus manual links to each licence register.
- **Coverage table** (*Source Catalogue → Coverage*): per authority, the publication types covered, each channel’s status
  (*live-verified on this computer*, *not yet verified*, *unavailable*, *failing*), the last successful check, and the manual registers.
- **robots.txt is respected** for every source: a page a publisher disallows is not read and is shown as *Unavailable — check manually*.
- **Document type and binding status** for every item (final rule, circular, consultation, guidance, enforcement, warning,
  licence change…). A consultation or draft is always *Proposal — not binding*.
- **Dates kept separate** — published, effective, consultation closes, compliance deadline, retrieved — and taken only from
  explicit wording in the publication, with the sentence and page shown. Unknown dates stay blank; nothing is inferred.
  Dates mentioned in a consultation are shown only as *proposed*.
- **Topic tags** (AML/CFT, capital, client money, leverage, trading restrictions, marketing, affiliates, reporting,
  governance, complaints, licensing), **references** (e.g. circular numbers) and **watchlists** for named firms and enforcement themes.
- **Which of our entities might be affected**: suggestions from each entity’s regulator, jurisdiction, licence type, services and
  client types — with the reasons — in a new *Applicability to confirm* view. A reviewer decides with a PIN.
- **Editable priority rules** (first match wins) with the matching rule shown on every item; reviewer overrides with a reason survive rule changes.
- A **corrected publication reopens the assessment**, highlights the changes and flags earlier applicability decisions to be confirmed again.
- `PROBE_SOURCES.bat` records how each regulator website answers (public pages only, robots.txt respected) for diagnostics.

## 1.4.1 — Fix for cryptography 51

- **Fixed:** with the newest encryption library (cryptography 51) every action that writes to the audit trail failed with
  “object has no attribute '_signing_key'” — this stopped the OFAC check from saving the notices it had read. The audit key
  is now derived from the data key directly. Signatures are identical to before, so existing audit trails still verify.
- **Fixed:** when notices were retrieved but could not be saved, the source now shows *Failing* with the reason
  (previously it kept showing “No publications yet”).

## 1.4.0 — OFAC news and team inbox (FOREX-COMPLIANCE Phase 1)

New menu group **Regulatory change**:

- **OFAC News & Inbox** answers three daily questions: what changed since my last review, which of our entities might
  be affected, and what to do next. Views: *New since my last review*, *Assigned to me*, *Awaiting review*, *Overdue*.
  Filters by source, date, priority, entity and owner. Your read status is personal; the review status is shared.
- Each item shows the official category, publication date, what changed (and a line-by-line comparison when the
  publisher amends a notice), why it may matter, a suggested action (labelled as a suggestion), owner, due date and full
  review history. Assign, comment, attach evidence (encrypted) and propose closure; a reviewer approves with a supervisor
  PIN (four-eyes).
- **Source Catalogue**: publisher, official address, jurisdiction, access method, covered categories, refresh interval,
  last attempt, last success, latest error and freshness. Sources: **OFAC Recent Actions** (OFAC retired its RSS feed on
  31 Jan 2025, so the official page is read) and the **Federal Register API** for OFAC documents.
- Automatic checks while the app is open (switchable; never in offline mode), timeouts, retries with back-off, approved
  hosts only. Outages keep the last data and show a red banner. The first import is labelled *historical* and does not
  notify anyone.
- A notice amended by OFAC keeps **one item with a new version** and the review is **renewed**.
- **Our entities** and **Team** set-up. Nothing is pre-filled; applicability stays *unconfirmed* until a reviewer decides.
- Kept strictly apart from screening: a news item never changes a screening result.
- Phase 0 assessment: `docs/PHASE0_ASSESSMENT.md`. Progress and rollback: `PROGRESS.md`.

## 1.3.1 — Checking the provider's own result

- **Provider result check** (Match Review Center, and in every exported report). Every ✓ / ×, score and age printed by
  Bridger, World-Check or WorldCompliance is re-checked against the values printed beside it:
  - *Provider result incorrect* — e.g. World-Check ticks Date of Birth for “23 Sep 2000 vs 2001”: the years differ.
  - *Provider result overstated* — e.g. Bridger “Score 100” when only the name agrees and the date of birth is year-only.
  - *Provider summary incomplete* — e.g. Bridger's Match Summary shows one birth year while its full profile lists two.
  - *Provider data conflicts with customer* — e.g. World-Check “Age 25 on 21 Nov 2026” means born 22 Nov 2000 – 21 Nov 2001.
  - *Clarified* — e.g. World-Check × on ID numbers when it holds no ID: “not compared”, not “different”.
- **Ages in source articles.** With your confirmation the app opens the news links printed in the report (no customer data is
  sent) and looks for an age next to the listed person's name (“Name, 24,”). With the article date this gives a 12-month birth
  window that is compared with your customer's date of birth.
- **Second look at your decision.** After you save a decision, the app flags it if the recorded evidence does not support it
  (e.g. a positive match without a confirmed strong identifier, or a false positive with nothing that excludes the customer).
  It never blocks or changes your decision.

## 1.3.0 — Your screening report formats

Built and tested on the three formats you send: **LexisNexis Bridger Insight XG** (Result Summary / Screening List Report),
**LSEG World-Check** (Match Details Report) and **LexisNexis WorldCompliance** (profile print-out).

- **Format recognition.** Each report is identified automatically. A dedicated reader per format keeps your customer's data and the
  listed person's data apart (the two side-by-side columns in World-Check and in Bridger's Match Summary are read cell by cell).
- **Start from the reports.** In *New Investigation*, drop the reports first: the customer's name, date of birth, gender,
  citizenship, country, account ID and national ID are pre-filled from the data the provider was screened with. Differences between
  the reports are shown in red before you create the case.
- **Wrong-case protection.** When a report is added to a case, the customer data inside it is compared with the case profile.
  A different name or date of birth produces a clear warning ("this report may not belong to this case").
- **Fill missing fields.** *Screening Report Analysis* shows the customer data each report was screened with and can copy any
  missing fields into the profile (it never overwrites what you entered).
- **Same subject across reports.** When Bridger, World-Check and WorldCompliance list the same person, the Match Review Center
  links the records (same provider ID, or same name and birth year). One decision can be applied to all linked records, with the
  link recorded in the rationale and the audit trail.
- **Year-only dates of birth** ("1991 (Inferred)", "1991/00/00") are read as partial dates, never as a contradiction, and the
  verification steps ask for the full date and the occupation — usually what settles a year-only match.
- **Name connectors** such as *bin, binti, ibn* are ignored for matching ("Farid Hakim Bin Example Rahman" = "Farid Hakim Example Rahman").
- Fictional replicas of the three layouts are in `samples/` (`tools/provider_samples.py`) for demos and tests.
  Real reports are never stored in the project.

# Release notes

## 1.2.0 — Client Criteria Check (December 2026)
* New **Client Criteria Check** page: plain-language criteria → Matches / Does not match / Insufficient information, each with explanation, exact quote and a link to the highlighted PDF page or the web page (text-fragment link). HTML dashboard export.
* Evidence from case PDFs and analyst-entered web pages (public http(s) only, local-network addresses refused, size/time limits, scripts ignored); local BM25 retrieval; deterministic number/unit/range/“since YEAR” comparison; negation and hedging detection; conflict detection.
* Optional OpenAI judgement with strict schema; any AI citation whose quote is not found in the source is discarded; numeric rules stay authoritative and disagreements are shown.
* Sidebar: always-visible collapse/expand button; most recent case opens automatically.
* 10 new tests (148 total).


## 1.1.0 — live release (December 2026)
**Live operation**
* Official XM logo downloaded automatically from the image xm.com publishes (host-locked, validated); shown in the sidebar and in PDF/Word/HTML reports. Manual retry and file upload remain available.
* **Live self-test** (Diagnostics): downloads every official list and queries every enabled source with a neutral term, checks OpenAI, logo and OCR — one report with record counts or exact errors.
* **OpenAI live**: *Test connection* lists the models your key can use and selects one; clear messages for invalid key, quota, missing model, network; refusal handling; last successful live call shown. Still off until you enable and authorise it.
* **OFAC non-SDN consolidated list** added; EU file fallback without token; each OFAC download restricted to its own file name. Endpoints re-checked against official publications (UK FCDO list is the sole UK list since 28 Jan 2026).
* **OpenSanctions** optional connector (sanctions/PEP/RCA from 300+ sources; key + licence required for business use).

**Fixed known issues from 1.0**
* No console window (pythonw / windowed exe), errors shown in a message box and logged to `logs\app.log`; **Quit** button.
* Desktop shortcut created by the installer.
* **Background monitoring**: daily rescreen via Windows Task Scheduler (`--monitor` headless mode), run log shows scheduled vs manual runs.
* **Supervisor approval (four-eyes)**: configurable decision types, supervisor PINs (salted PBKDF2, lock-out), approve/return with comment, must differ from the analyst, fully audited; dashboard tile.
* **All scripts transliterated** (anyascii fallback): Chinese/Korean spacing variants handled; vowel-less scripts (Hebrew/Arabic) never produce a false "contradiction".
* Database schema v2 migration (automatic, with backup); diagnostics PDF-engine version fixed; prototype wording removed.

**Tests:** 138 passing (11 new for 1.1). Frozen build verified on Linux including transliteration data and `--monitor`.


## 1.0.0 — consolidated rebuild (December 2026)

### Audit of v0.30 (what was found)
| Finding in v0.30 | Impact | Resolution in 1.0 |
|---|---|---|
| Tkinter UI with business logic embedded in widgets (`main.py`, `workspace/*`); 7 of 75 tests could not run without a display | Hard to test, maintain or make professional | Rebuilt: FastAPI services + React/TypeScript UI; logic fully separated and tested headless |
| PDF parser processed each page independently | Candidates that continue onto the next page were split / lost their fields | Cross-page block segmentation with page provenance (tested) |
| Date fields only partly separated | Risk of listing/update dates being read as DOB | 25 field families; source/listing/update/enforcement dates stored separately; unlabelled dates never become DOB (tested) |
| Any field difference produced "Conflicting evidence" | Nationality/residence differences treated like DOB conflicts | Strong vs weak identifiers; nationality/residence differences → *Requires verification* |
| Local archive unencrypted; snapshots plaintext | Confidentiality | Field-level encryption + encrypted PDFs, DPAPI-protected key |
| Limited event log; decisions editable in-session | Traceability | Append-only decisions, keyed hash-chain audit, verification UI |
| Separate pop-up windows for PDF review / match centre | Fragmented workflow | Single Match Review Center with four panels |
| API keys only in memory | Re-entry each session | Encrypted secret storage, never exported |
| No candidate split/merge, no correction history | Extraction errors hard to fix transparently | Correct / add / remove / split / merge with originals preserved |

### Preserved (ported and re-tested)
OFAC/UN/UK/EU list parsers with official-host and redirect validation, size and DTD/entity limits · all 15 keyless research connectors, GDELT pacing/cooldown/cache, optional GNews/NewsData/Serper adapters, manual search-engine links · local OCR approach · fictional samples. 54 v0.30 connector tests ported and passing.

### New
Match Review Center · deterministic identity engine with 7 attribute statuses and transliteration · page highlighting · candidate count / page-marker reconciliation · prompt-injection flagging · isolated PDF extraction · case management, tasks, review dates · customer database with duplicate detection · evidence register with verification statuses and provenance · PDF/Word/Excel/HTML/JSON reports with audit reference · bulk CSV/XLSX screening · monitoring rescreens with diffs · API management with health checks and manual list import · security page, backups, retention · diagnostics with redacted export · OpenAI orchestration layer (disabled) · fictional demo · Windows installer/launcher/PyInstaller spec · documentation · 127 automated tests and a synthetic benchmark.

### Fixed during this release's own testing
* PDFium is not thread-safe: concurrent page renders crashed the server → all in-process PDFium calls serialised (120-request concurrency test passes).
* A crashed extraction process caused a 3-minute wait → crash detected within ~0.25 s with a clear message.
* Table-style rows lost their spacing in text extraction → inline field splitting.
* Research connector bound its HTTP function at import time → now patchable for simulated failure tests.

### Upgrade from v0.30
v0.30 data (`~/.aml_intelligence_test/cases.sqlite3`) is not migrated automatically: it was an unencrypted test archive of fictional data. Keep the old folder as a backup; install 1.0 into a new folder.
