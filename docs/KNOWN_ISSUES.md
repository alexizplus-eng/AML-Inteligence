# Known issues and limitations (2.2.0)

1. Run Diagnostics on the deployment network. Live source availability, account access and response formats can change.
2. The offline installer needs validation on a clean Windows workstation. It is unsigned. Test desktop startup, web mode, recovery and scheduled tasks on the target configuration.
3. The sample layouts are fictional. Validate extraction and matching on approved anonymised exports before relying on them.
4. **PEP/RCA coverage** without OpenSanctions is limited to UK Parliament and Wikidata — not global PEP screening. OpenSanctions requires a key and, for business use, a licence.
5. The shared web edition supports individual accounts. Use one web process with local SQLite storage. No central SSO or multi-server job coordination is included.
6. Scheduled monitoring runs while the PC is on and the user is logged on (per-user Task Scheduler task).
7. OCR needs a separate Tesseract install; low-confidence pages are flagged.
8. The similarity threshold (0.85) is a sensible default, not a statistically calibrated value.
9. OpenAI model names and prices change: use *Test connection* and update the per-token prices for accurate cost estimates.
10. Code signing is not configured; Windows SmartScreen may warn about the built `.exe`.
11. The team exercise simulates simultaneous work on one host. It cannot predict a full working day with large PDFs, live list downloads or a particular network.
12. Old clearances require review after upgrade. Complete web drafts before moving from schema 9. Back up existing data and keys.
13. If a listing disappears without an explicit explanation the application keeps the previous FATF state. Verify it manually. Some genuine changes, especially black-list removals, will need separate confirmation before the snapshot can be updated.
14. Ask GPT only transmits the confirmed text alongside general instructions. Sensitive pattern checks cannot identify all personal information. The AI budget is an application estimate.
