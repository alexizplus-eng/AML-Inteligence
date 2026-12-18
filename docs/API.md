# Local REST API

Base URL: `http://127.0.0.1:<port>/api` (port chosen at launch). Every request except `/api/health` must send the header `X-AML-Token: <session token>` (or `?t=` for file links opened in the browser). The token is generated at each launch and embedded only in the served UI. Long operations return a **job** object; poll `GET /api/jobs/{id}` (fields: status, progress, message, sources[], result, error) and cancel with `POST /api/jobs/{id}/cancel`.

Errors: `400` validation (`{"detail": "..."}`), `401` missing/invalid token, `403` disallowed host, `404` not found **or belongs to another case**, `409` AI disabled.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | health |
| `GET` | `/api/meta` | meta |
| `GET` | `/api/dashboard` | dashboard |
| `GET` | `/api/cases` | cases |
| `POST` | `/api/cases` | create case |
| `GET` | `/api/cases/{cid}` | get case |
| `PUT` | `/api/cases/{cid}/profile` | update profile |
| `PATCH` | `/api/cases/{cid}` | patch case |
| `DELETE` | `/api/cases/{cid}` | delete case |
| `GET` | `/api/cases/{cid}/audit` | case audit |
| `POST` | `/api/cases/{cid}/documents` | upload |
| `GET` | `/api/cases/{cid}/documents/{did}/file` | doc file |
| `GET` | `/api/cases/{cid}/documents/{did}/pages` | doc pages |
| `GET` | `/api/cases/{cid}/documents/{did}/pages/{page}.png` | page png |
| `GET` | `/api/cases/{cid}/documents/{did}/pages/{page}/highlight` | highlight |
| `GET` | `/api/cases/{cid}/candidates` | candidates |
| `GET` | `/api/cases/{cid}/candidates/{kid}` | candidate |
| `POST` | `/api/cases/{cid}/candidates` | manual candidate |
| `PATCH` | `/api/cases/{cid}/candidates/{kid}/attributes` | edit attr |
| `POST` | `/api/cases/{cid}/candidates/{kid}/split` | split |
| `POST` | `/api/cases/{cid}/candidates/merge` | merge |
| `PUT` | `/api/cases/{cid}/candidates/{kid}/draft` | draft |
| `POST` | `/api/cases/{cid}/candidates/{kid}/decisions` | decide |
| `GET` | `/api/cases/{cid}/candidates/{kid}/draft-comment` | draft comment |
| `POST` | `/api/cases/{cid}/candidates/{kid}/ai-review` | ai review |
| `GET` | `/api/lists` | lists |
| `POST` | `/api/lists/{key}/refresh` | refresh list |
| `POST` | `/api/lists/{key}/import` | import list |
| `POST` | `/api/cases/{cid}/sanctions` | run sanctions |
| `POST` | `/api/cases/{cid}/sanctions/{run_id}/promote` | promote hit — Add a sanctions-list hit to the investigation as a candidate (so it is reviewed in the Match Center). |
| `GET` | `/api/research/catalogue` | catalogue |
| `GET` | `/api/research/links` | links |
| `POST` | `/api/cases/{cid}/research` | run research |
| `POST` | `/api/research/health` | source health — Check connectivity using a neutral public test term (no customer data). |
| `POST` | `/api/cases/{cid}/findings` | add finding |
| `PATCH` | `/api/cases/{cid}/findings/{fid}` | update finding |
| `POST` | `/api/cases/{cid}/tasks` | add task |
| `PATCH` | `/api/cases/{cid}/tasks/{tid}` | set task |
| `GET` | `/api/tasks` | all tasks |
| `GET` | `/api/cases/{cid}/report` | report |
| `POST` | `/api/bulk` | bulk run |
| `GET` | `/api/bulk/{jid}/export` | bulk export |
| `GET` | `/api/monitoring` | monitoring |
| `POST` | `/api/monitoring/run` | monitoring run |
| `GET` | `/api/jobs` | list jobs |
| `GET` | `/api/jobs/{jid}` | job |
| `POST` | `/api/jobs/{jid}/cancel` | cancel |
| `GET` | `/api/settings` | get settings |
| `PUT` | `/api/settings` | put settings |
| `PUT` | `/api/settings/secret/{name}` | put secret |
| `GET` | `/api/ai` | ai settings |
| `PUT` | `/api/ai` | put ai |
| `GET` | `/api/audit` | audit |
| `GET` | `/api/audit/verify` | audit verify |
| `GET` | `/api/security` | security |
| `POST` | `/api/security/backup` | backup |
| `POST` | `/api/security/retention/apply` | retention |
| `GET` | `/api/diagnostics` | diagnostics |
| `GET` | `/api/diagnostics/export` | diagnostics export |
| `GET` | `/api/four-eyes` | get four eyes |
| `PUT` | `/api/four-eyes` | put four eyes |
| `POST` | `/api/supervisors` | add supervisor |
| `DELETE` | `/api/supervisors` | del supervisor |
| `POST` | `/api/cases/{cid}/decisions/{did}/review` | review |
| `GET` | `/api/monitoring/schedule` | get schedule |
| `PUT` | `/api/monitoring/schedule` | put schedule |
| `POST` | `/api/shutdown` | shutdown |
| `POST` | `/api/ai/test` | ai test |
| `POST` | `/api/selftest` | selftest |
| `GET` | `/api/selftest/last` | selftest last |
| `POST` | `/api/logo/official` | official logo |
| `POST` | `/api/demo/load` | load demo |
| `GET` | `/api/demo/report.pdf` | demo pdf |
| `POST` | `/api/logo` | upload logo |
| `DELETE` | `/api/logo` | delete logo |

### Main payloads
- `POST /api/cases` `{"profile": {...}, "allow_duplicate": false}` → `{id, ref}` or `{duplicates: [...]}`
- Profile keys: `subject_type` (individual|corporate), `full_name`, `first_name`, `middle_name`, `last_name`, `aliases`, `maiden_name`, `dob`, `place_of_birth`, `nationalities`, `residence_country`, `gender`, `occupation`, `employer`, `address`, `customer_ref`, `id_numbers` [{type, number}], `additional_info`, `trading_names`, `registration_number`, `lei`, `incorporation_date`, `jurisdiction`, `business_activity`, `directors`, `shareholders`, `ubos`.
- `POST /api/cases/{cid}/documents` multipart `files[]`, `ocr_enabled`, `ocr_lang` → job.
- `POST /api/cases/{cid}/candidates/{kid}/decisions` `{"decision": "Positive Match|Possible Match|False Positive|Insufficient Information|Escalated|Pending Review", "rationale": "...", "references": [], "follow_up": ""}`
- `PATCH /api/cases/{cid}/candidates/{kid}/attributes` `{"key": "dob", "index": 0|null, "value": "...", "reason": "..."}` (empty value removes; original kept).
- `POST /api/cases/{cid}/research` `{"candidate_ids": [..], "sources": [..], "consent": true}` → job.
- `GET /api/cases/{cid}/report?format=pdf|docx|xlsx|html|json&detailed=true&candidates=1,2`
- JSON report = the full structured model (customer, scope, candidates with comparison/evidence/decision, limitations, unresolved errors, report_id, content_sha256) for transfer into other AML systems.

## Team workflow in 2.2.0

- GET /api/team/case-index returns reference, display name, owner and status for the signed-in workspace. Cases are shared across the team.
- PATCH /api/cases/{id}/work accepts expected_assignee. Use null to claim an unassigned case. The UI also sends expected_decision_id when saving a decision. A conflicting request is rejected with a reload message.
- GET /api/assistant returns availability and the configured model. POST /api/disclosure/preview with action assistant and params.question returns a single-use disclosure ID. POST /api/assistant with question and disclosure_id returns answer, model and estimated_usd. No case ID is accepted as context.
- GET /api/metrics/time includes last_30_days.average, minutes_saved_per_case and total_minutes_saved. A negative value means longer elapsed time. Missing measurements are null.
- Monitoring results contain baseline_runs keyed by source. An unavailable source is omitted until a valid comparison is possible.
