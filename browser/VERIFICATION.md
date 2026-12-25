# Browser screening verification · 23 December 2026

All documents, records, login accounts and identity images used for the tests were fictional. These checks cover known layouts. They do not measure accuracy on production exports, document authenticity, real customer outcomes or colleague usability.

## Delivered files

- `AML_Intelligence.html` in the project root. Size 18,030,064 bytes. SHA-256 `3fd060a977dbdfd984ee3beb790261e54cf7c7e613a0b955bb566824b4913b87`.
- `dist_windows/AML_Web_IT` contains 144 files for review and private deployment. The checks compared each file with its intended source and found no Windows program binaries. The packaged frontend matched the newly compiled Vite assets.
- The active portable application received the updated provider reader and web entry route. Both original modules were checked against Git revision `d20059b` and backed up in `Source/build/html-checks/before-html` before replacement. The portable Python runtime read all three sample PDFs after the change. No customer database was migrated.

## Tests and results

| Check | Result |
| --- | --- |
| Python suite | 388 passed and 10 subtests passed. Two browser-related skips in that environment. One test client deprecation warning. |
| Existing browser and quick search tests | All seven tests in the two affected files passed separately on Edge with an isolated launch adapter. The first adapter run failed four tests because the test launcher also ran in Windows child processes. The rerun used a guarded launcher. No assertions were disabled. |
| Full web application | Anonymous access to cases was denied. An analyst signed in through the direct HTML route. An upload with 363 records loaded, opened for comparison and persisted after a reload. No analyst decisions were created. |
| Web build | TypeScript and Vite built successfully. All six quick project release checks passed. |
| Standalone Edge file | All eight scenarios in `verify.py` passed. No page errors or outgoing HTTP(S) requests from the page were observed. Screen widths tested were 390, 960, 1280 and 1366 pixels. |
| Save and resume | Encrypted file reopened with its PDFs and note, rejected an incorrect password, and re-ran the comparison. |
| Failure cases | A declared count of 20 with only two records extracted triggered a warning. A document with embedded instructions was flagged. Duplicate and invalid files were rejected without replacing the other reports. |
| OCR | A synthetic English text image initially lost the last letter in Ali. Resampling for small images corrected this sample. The final image and PDF checks included both parents, preview and explicit field confirmation. OCR remains fallible. |

## Country focus

The standalone HTML and packaged web application each processed a fictional 14-record report. Ten records appeared in Review first, including four priority alerts across countries. Two foreign fraud records appeared in Other countries and two ambiguous records in Country unclear. All 14 remained open. Checks covered the original page links, switching the filter off and the effect of profile changes. A separate 363-record upload in the full web application retained all records after reload. The standalone large-case test retained all 363 records and identified the expected 25 priority items.

The portable runtime placed a Canadian fraud record in Other countries, a Canadian sanctions record in Review first with priority, and a domestic Cypriot fraud record in Review first for a Cypriot customer. The changed Python modules and active web assets matched across the source, portable and IT packages. The previous HTML, modules and web assets were preserved in `Source/build/html-checks/country-review/before-country/`.

Country routing only changes the review order. It does not register decisions, certify the accuracy of country fields, or infer the country of an event from its publisher. A source may omit or mislabel the relevant country or risk. Check ambiguous records and the original pages before completing a case.

## Additional names, chronology and local exclusions

The local scenario used nine fictional records. The browser flagged an extra name, checked an alternative spelling and alias, recognised an appointment and an offence in 2010 and kept name-only, age-only, PEP and sanctions examples open. Two records with conflicting complete dates of birth and permanent national IDs could be selected. No decision existed until the tester explicitly confirmed both records and referenced the source. Both persisted after encrypted save and reopen. Reopening one record manually and changing the customer date of birth returned both to review. The event history retained both exclusions and both reopenings.

The local reviewer name is self-entered. The history is part of the encrypted working file and does not authenticate a staff account or replace an approved server audit. Local decisions are scoped to one customer profile, the documents, extraction settings, rules and compared evidence. No decisions were carried into another case.

The independent server scenario exercised 15 records with simulated screening conditions and verified fictional evidence. Only one met the existing controlled automatic exclusion policy. Sensitive cases and age concerns retained their veto. The policy was not enabled on any live installation. The installed portable reader was checked separately for the extra name and age range. The earlier HTML and original Python modules were backed up under `Source/build/html-checks/name-age/`.

## Comparing the three layouts

One fictional PDF per layout was processed in the standalone file and with the native reader. For each PDF the tests compared customer extraction, listed name, source pages, reference IDs and nine identity comparison fields including their evidence. They agreed for all three files. The portable runtime also located the intended pages.

| Layout | Record pages | Special handling |
| --- | --- | --- |
| LexisNexis Bridger Insight XG | 3 | Checks input and listed values separately. A high provider score cannot confirm identity. |
| LSEG World-Check One Match Details | 1 and 2 | Handles a blank submitted column. Missing KEY DATA produces a warning instead of using the customer's comparison values as a biography. |
| LexisNexis WorldCompliance Profile | 1 | Reads the listed person. This sample provides no customer profile. |

World-Check and WorldCompliance profiles with distinct IDs on separate pages are split. Multiple IDs on one page require a separate report or manual verification. Matching desktop and browser results cannot establish that every provider export or scanned table was interpreted correctly.

## Large cases

In one 363-record example, two records were shown first, two had parent discrepancies, one had an age and role alert, and 358 name-only records were grouped and could be expanded. A client born in August 2002 was shown as age 7–8 during 2010. The comparison preserved the expanded group when returning from a record. The printable summary included all 363 records. In a separate Bridger scenario all 363 record numbers were present and records 30 through 54 were the 25 expected priority alerts. No missing detail, age estimate or parent mismatch automatically resolved an identity.

## Release boundaries

The standalone file uses a local English OCR engine. It does not import the desktop database, fetch live sources, perform approvals or maintain a shared audit log. Its working files are separate from server cases. The full web service was tested using its packaged code with a Windows loopback server and a disposable database. Docker was unavailable. No company server, TLS certificate, production authentication policy or customer data was used.

The server lockfile pins Pillow 13.0.0. Review [the GitHub advisory](https://github.com/advisories/GHSA-rr9w-vmjp-9cg9) before any production deployment. It lists no patched version at the time of this check. A source search found no direct ImageMath calls in the application. This is not a dependency security sign-off. The standalone HTML uses PDFium and the browser canvas for image rendering and does not bundle Pillow.

For a company pilot, compare anonymised examples of each export with the original report on an approved workstation. Include repeated names, multiple records per page, scanned tables, missing identifiers and continuation pages. Resolve every count or ownership discrepancy before relying on the screening.
