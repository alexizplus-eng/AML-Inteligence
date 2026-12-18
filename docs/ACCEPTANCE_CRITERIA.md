# Acceptance criteria and status

Legend: ✅ met and covered by automated tests · 🟡 implemented, verified manually / partially · ⛔ not verifiable in the build environment (see notes)

| # | Criterion (from the brief) | Status | Evidence |
|---|---|---|---|
| 1 | No candidate silently disappears (count reconciliation, unrecognised layouts flagged) | ✅ | `test_parser::test_declared_count_mismatch_flagged`, `test_unsupported_layout…`, benchmark |
| 2 | No unsupported information invented (missing ≠ contradictory, no inferred values, AI citations validated) | ✅ | `test_identity::test_missing_is_not_contradictory`, `test_ai::test_fabricated…` |
| 3 | No external failure interpreted as clearance | ✅ | `test_sanctions::test_unavailable_source_is_incomplete_never_clear`, `test_api::test_research…partial_results` |
| 4 | No analyst notes lost (autosaved drafts across candidate switches) | ✅ | `test_services::test_drafts_persist…`, `tests/e2e/test_ui.py` |
| 5 | No decisions attached to the wrong candidate / case | ✅ | `test_services::test_cross_case_isolation`, `test_decisions_are_append_only…` |
| 6 | No confidential information in logs / diagnostics | ✅ | `test_services::test_audit_contains_no_personal_data`, `test_api::test_secrets_encrypted_and_not_exported` |
| 7 | Application remains responsive (background jobs, isolated PDF process, concurrency) | ✅ | job API tests; 120-request concurrent render test; GUI tests |
| 8 | Every material finding has traceable evidence (page/line/text; URL/query/dates) | ✅ | `test_parser::test_multiple_candidates…provenance`, findings tests |
| 9 | Existing validated functionality preserved | ✅ | 54 ported v0.30 connector tests |
| 10 | Identical name alone never establishes identity | ✅ | `test_identity::test_identical_name_alone_never_strong` |
| 11 | Source dates never DOB; provider score never probability | ✅ | `test_parser::test_source_dates_never_become_dob`, `test_identity::test_provider_score…` |
| 12 | Nationality/residence differences never exclude; associations not identity | ✅ | `test_identity` |
| 13 | Three classifications kept separate | ✅ | data model + UI lanes; report model |
| 14 | Decisions require rationale; history never overwritten | ✅ | `test_services`, `test_api::test_demo_workflow…` |
| 15 | Uploaded documents treated as untrusted (injection flagged, isolated parsing, limits) | ✅ | `test_parser::test_prompt_injection…`, `test_damaged_pdf…`, `test_non_pdf…` |
| 16 | Encryption at rest, secrets not in plaintext | ✅ | `test_services::test_encryption_at_rest`, `test_api::test_secrets…` |
| 17 | Tamper-evident audit trail | ✅ | `test_services::test_audit_chain_detects_tampering` |
| 18 | Reports in PDF, Word, Excel, HTML, JSON; malicious content escaped | ✅ | `test_api::test_demo_workflow…`, `test_report_escapes_malicious_content` |
| 19 | Bulk screening with validation, duplicates, export; monitoring diffs without duplicate alerts | ✅ | `test_sanctions::test_bulk…`, `test_monitoring_records_differences` |
| 20 | App fully usable without an OpenAI key; AI disabled until authorised | ✅ | `test_api::test_ai_disabled_by_default`, `test_ai::test_disabled_unless…` |
| 21 | Demo usable without external APIs | ✅ | GUI + API demo tests run with all external hosts blocked |
| 22 | No clipping/overflow at common resolutions | 🟡 | GUI tests at 1280×720, 1366×768, 1600×1000 (Chrome/Linux); Windows display scaling 125–150 % not tested |
| 23 | Windows: non-technical analyst can start without terminal | 🟡 | Installer + desktop shortcut + no-console start; launcher verified on Linux, Windows via `REAL_TIME_TESTING.md` |
| 24 | Windows executable | ⛔ | PyInstaller spec built and run on Linux; Windows build untested |
| 25 | Live official lists and APIs | 🟡 | Endpoints re-verified against official publications; in-app **Live self-test** confirms on the user's network |
| 26 | Extraction accuracy measured with labelled cases | 🟡 | Synthetic benchmark only (`tools/benchmark.py`); real provider samples needed |
| 27 | Live OpenAI | 🟡 | Connection test + model selection + error handling; needs the user's key (simulated-transport tests pass) |
| 28 | Supervisor approval (four-eyes) | ✅ | `test_live_features::test_four_eyes_workflow`, browser flow |
| 29 | Scheduled monitoring outside the app | 🟡 | `--monitor` mode tested (source + frozen); Task Scheduler integration Windows-only |
| 30 | Safe schema migration | ✅ | `test_live_features::test_migration_from_v1_keeps_data` |
