# Security, privacy and limitations

## Controls implemented
| Area | Control |
|---|---|
| Data at rest | Fernet (AES-128-CBC + HMAC-SHA256) encryption of profiles, extracted report text, candidates, decisions/rationale, drafts, findings, tasks, API keys and stored PDF files. SQLite `secure_delete` on. |
| Key protection | Windows: data key wrapped with **DPAPI** (current-user scope). Other OS (development): owner-only key file — weaker, reported in the app. |
| Network exposure | Server binds to **127.0.0.1** only; random port; **per-launch session token** required for every API call; Host-header allow-list (DNS-rebinding protection); CSP, `nosniff`, `no-store`, frame restrictions. |
| Uploaded PDFs | Magic-byte and size (40 MB) / page (500) limits; text extraction in an **isolated child process** with timeout and crash detection; no JavaScript, forms or attachments executed; instruction-like text flagged and never acted on. |
| External transfers | Research requires explicit per-run consent; only candidate names are sent; consent is audited. Official list downloads only from validated official HTTPS hosts/redirects; certificate verification never disabled; size limits; DTD/entity rejection; SHA-256 recorded. |
| AI | Disabled by default; requires enable + key + authorisation; data minimisation (customer DOB excluded unless allowed); untrusted text fenced and sanitised; schema + citation validation; decision language rejected; spending limit. |
| Four-eyes | Supervisor PINs stored only as salted PBKDF2-SHA256 (240k iterations); 5 failures → 10-minute lock; supervisor ≠ analyst; approvals/returns audited. |
| Branding download | Only `https://cloud.xm-cdn.com/…/XM-logo.jpg` (the image xm.com publishes); redirects to other hosts refused; size/format validated and re-encoded. |
| Integrity | Append-only decisions with supersedes-links; attribute corrections keep originals; split/merge keep superseded originals; case isolation checks on every read/write. |
| Audit | Keyed hash chain (HMAC derived from the data key) over every audit record; verification in UI; audit details contain identifiers only, never personal data. |
| Logging & diagnostics | No request logging of payloads; diagnostic export redacts paths and excludes customer data and secrets. |
| URLs | Only http(s) links are recorded or opened; links open in a new browser tab with `noopener noreferrer`. |
| Backups & retention | Online SQLite backup + encrypted document copies; configurable deletion of closed cases after N days with preview and confirmation. |

## Known limitations (be explicit with stakeholders)
* **Single workstation design.** Four-eyes approval with supervisor PINs is available; there is no central multi-user server, SSO or role-based login yet.
* Anyone who can run code as the same Windows user can decrypt the data; protect the PC with full-disk encryption, endpoint protection and screen lock.
* Exported reports, backups and diagnostic files leave the encrypted store.
* Not penetration-tested, not certified. Dependencies should be scanned (e.g. `pip-audit`) before deployment.
* Technical safeguards do not by themselves make a deployment GDPR- or AML-compliant: lawful basis, DPIA, retention schedule, vendor/API terms and licensing must be assessed by the organisation.
* **Real customer data must not be used until organisational approval, security assessment, licensing review and data-protection requirements have been completed.**
