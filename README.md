# AML Intelligence 2.5.1

AML Intelligence helps an analyst compare screening reports with a customer profile, verify evidence against original pages and document a decision. Start in **My work** to reopen a case or begin a new screening.

## Run the source on Windows

1. Install Python 3.12 or 3.13 with the Python launcher. Download the source from GitHub and extract it to a short folder such as `C:\AML_Intelligence`.
2. Run **INSTALL_WINDOWS.bat** once with internet access to install the locked dependencies. If installation fails, see [Troubleshooting](TROUBLESHOOTING.md).
3. For a first look, run **START_DEMO.bat**. It uses fictional records in a separate workspace.
4. For normal desktop use, run **START_AML.bat**. Use **Cases** to resume a saved case. Check **Screening reports** before adding more files.
5. For a team deployment, read the [deployment guide](docs/DEPLOYMENT.md) before using **START_WEB.bat** or Docker.

The source includes a prebuilt web interface. The portable Windows runtime and installer are separate distribution artifacts. The Windows packaging scripts in `tools/windows_installer` include the fix for launching from another folder.

## Review a case

- Enter verified customer details and upload the screening PDF. Select **Local OCR for scanned pages** if the appropriate Tesseract language pack is installed. Always compare OCR text with the original.
- After import, start with **Review first** in **Match review**. Check **Risk flags** and **Differences**, then expand any **Name only** groups that need more evidence. Grouping keeps every underlying record open. Only an authorised review can confirm a positive match.
- **Check ID document** reads optional identity scans locally. Select only values you have verified against the original. **Check Google** previews a batch of distinct report queries if an administrator has enabled Google via Serper.
- Follow the page references and compare dates, identifiers, relationships and contradictory evidence. Document the decision and any necessary approvals. A name similarity score cannot establish identity.
- If the connection drops during case creation, leave the form open. Use **Retry this save** on the same form after reconnecting. If the service stopped, reopen the launcher, find the case by reference and check which documents finished uploading.

For detailed steps see the [user guide](docs/USER_GUIDE.md), [demo guide](docs/DEMO_INSTRUCTIONS.md), [testing notes](docs/VERIFICATION_2.5.1.md) and [release notes](RELEASE_NOTES.md).

## Protect customer records

Use fictional records during evaluation. Never commit case databases, customer documents, API credentials, keys, logs or diagnostic exports. Before working with real data, check access controls, provider permissions, source availability, backups and local policy with the responsible team. Review the [security notes](docs/SECURITY.md), [known limitations](docs/KNOWN_ISSUES.md) and [team pilot guide](docs/TEAM_PILOT.md).

## Build and verification

- In `frontend`, run `npm ci` and `npm run build` to reproduce the committed TypeScript and Vite build. Check the generated assets against the Git diff before publishing.
- Run `python tools/release_check.py --quick` for the local version, privacy, placeholder, migration, asset and dependency checks.
- With `PYTHONPATH` set to `backend`, run `python tests/check_workflow_http.py` for isolated HTTP checks. For the full suite install the development dependencies and use pytest. Review [live testing](docs/REAL_TIME_TESTING.md) separately before connecting external services.

Made by AML (Alexander W. Boyiadji)
