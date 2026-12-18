# Troubleshooting

| Symptom | What to do |
|---|---|
| Connection lost, Failed to fetch, or Case list unavailable | Keep the form open. Reconnect and use **Retry this save** on that form if offered. If the service has stopped, open the launcher and check **Cases** and **Screening reports** before entering anything again. Unsaved fields and chosen files stay in the original window only. |
| *"Python 3.10 or newer was not found"* | Install Python from python.org, tick **Add python.exe to PATH**, run `START_AML.bat` again. |
| Installation fails with SSL / certificate / proxy errors | Your network inspects HTTPS. Ask IT for the proxy settings (`pip config set global.proxy http://proxy:port`) or the corporate root certificate. **Do not disable certificate verification.** |
| Window does not open | The app falls back to your default browser. The console shows the address (`http://127.0.0.1:<port>/`). Set `AML_NO_APP_WINDOW=1` to always use the default browser. |
| "Session token missing" | Open the app through `START_AML.bat`, not by opening the HTML file or an old browser tab. |
| Port already in use | Close other copies of the app; or set `AML_PORT` to a free port. |
| Sanctions list shows **Unavailable** | Your network blocks the official host. Download the XML from the official page (link in API Management) and use **Import XML**. Screening against an unavailable list is always reported as incomplete. |
| EU list download fails on Windows | `truststore` must be installed (it is in requirements). Corporate TLS inspection may require IT to trust the EU host. |
| Research source "HTTP 429 / rate limited" | Provider limit. GDELT enforces a cooldown; retry later. Limits are never bypassed. |
| Scanned PDF gives no candidates | Install Tesseract OCR (with language packs) and re-import, or add candidates manually from the page image. |
| "Password-protected PDF" | Ask the provider for an unprotected export. |
| "Extraction process stopped unexpectedly" | The PDF is malformed. Re-export it from the provider or print to PDF. |
| Data folder on another drive | Set environment variable `AML_DATA_DIR` before starting. |
| "Encrypted record could not be decrypted" | The data folder was copied from another Windows user/PC. DPAPI keys are user-bound; restore on the original account. |
| Something else | *Diagnostics* → **Export redacted diagnostics** and share that file (contains no customer data). |

Data folder (default): `%LOCALAPPDATA%\AML_Intelligence` — database, encrypted documents, cached lists, backups.
