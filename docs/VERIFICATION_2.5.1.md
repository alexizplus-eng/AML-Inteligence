# AML Intelligence 2.5.1 verification

18 December 2026

## Windows and case recovery

The desktop and demo batch files now resolve the runtime relative to the portable folder before starting Python. The launcher passes the working directory to Windows separately. A wrapper calling the batch file by relative name previously caused Windows to look for Python under the backend directory.

| Check | Result |
| --- | --- |
| Windows launch paths | Six passed, including a relative call, direct desktop launch, the two versioned shortcuts and the isolated demo. Each started the packaged service and returned the expected case list. |
| Edge navigation | The repaired Windows shortcut started the service. In an isolated Edge profile, My work, Cases and New case loaded and the OCR control appeared. |
| Interrupted save | The test deliberately lost the first successful response. Retrying created exactly one fictional case with two reports and 364 records. |
| Window lifecycle | A simulated browser handoff and repeated launches shared the same address. Closing a second Edge window left the first usable. The case reopened after refreshing. |
| Local OCR | Tesseract extracted the expected name and date of birth from a synthetic English scan and a separate ID image. The report card identified the scanned page. |
| HTTP workflows | Desktop and web checks passed using source and portable runtimes, including access controls, original files, simulated AI review, exports and case closure safeguards. |
| Targeted regression tests | 121 tests passed, including Windows path resolution and concurrent save retries. One simulated rate-limit case emitted a resource cleanup warning. |
| Quick release checks | Six passed, covering version consistency, the project privacy scan, placeholders, schema migrations, UI assets and dependency pins. |

## Using local OCR

Install Tesseract and the language data for the document. For a new case select **Use local OCR for scanned pages**. In an existing case, open **Screening reports** and select **Local OCR for scanned pages** and the language before adding a new PDF. The tested machine had English recognition data.

The importer reads text pages directly and attempts OCR on up to 40 pages without embedded text per report. The report card lists **OCR on page(s)**. Use **Extracted text** and **Original PDF** to verify names and dates. Installing Tesseract does not rerun past imports. Review skipped or unreadable pages manually.

## Scope

Testing used separate data folders and fictional examples. The results describe those checks only. They do not measure colleague performance, production accuracy or availability of live providers. Some automated Edge launches stalled before the form appeared and were repeated in isolated profiles. The full pytest suite, the standard frontend type check and a fresh installation on a second Windows computer were not verified in this run.
