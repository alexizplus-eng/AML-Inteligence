# Real-time testing checklist (Windows PC, ~30 minutes)

Use fictional or public test names only until your organisation approves real customer data.

## A. Install and start (5 min)
1. Unzip into a new folder, e.g. `C:\AML_Intelligence_1.1` (keep the old version as backup).
2. Double-click **`INSTALL_WINDOWS.bat`** → wait for "Installation complete". A desktop shortcut **AML Intelligence** is created.
3. Open the shortcut. The app opens in its own window — **no black console window**.
   *If nothing opens within 20 s:* see `%LOCALAPPDATA%\AML_Intelligence\logs\app.log` and `TROUBLESHOOTING.md`.
4. Within a few seconds the **official XM logo** (downloaded from the image xm.com publishes) appears top-left. If not: *Application Settings → Branding → Download official logo from xm.com*.

## B. Live connectivity (5 min)
5. *Diagnostics → **Run live self-test***. Expect each official list to show *Completed* with a record count:
   OFAC SDN ≈ 15–19k · OFAC non-SDN ≈ 400+ · UN ≈ 1,000+ · UK ≈ 6,000+ · EU ≈ 5,000+ (counts change daily).
   Research sources should show *Completed*. Any *Unavailable* line shows the exact error (usually corporate proxy/firewall → ask IT to allow that host; never disable certificate checks).

## C. Live sanctions screening (5 min)
6. *New Investigation* → Corporate → legal name **Bank Melli Iran** → Create.
7. *Sanctions Screening → Run screening*. Expect at least an OFAC SDN potential match with its record ID (other lists only if they currently list it); open it → *Official source page* and compare.
8. New individual case with a public sanctioned name you know from the official lists → confirm DOB/nationality comparisons and the *Strong / Possible / Conflicting* label make sense.

## D. Screening report + identity resolution (5 min)
9. In that case, *Screening Report Analysis* → drop `samples\Test_Multi_Candidate_Page.pdf` (customer **John Example**, DOB 1970-02-20 works best — create that case).
10. Check: 3 candidates, count reconciled, "Date listed" not used as DOB. Open the Match Review Center, click a **p.1** chip → highlighted line on the page.
11. Try `Test_Embedded_Instructions.pdf` (flagged), `Test_Wrong_Candidate_Count.pdf` (count warning), `Test_Scanned_Report.pdf` (needs Tesseract OCR installed).
12. If allowed, try an **anonymised or fictional export from your real provider** and note any field the parser misses (send me the layout description, not the data).

## E. Live public research (3 min)
13. On a candidate → *Public sources → Run public-source research* → confirm the consent screen → results arrive per source with status; open one, set *Verified original source*.

## F. Four-eyes approval (3 min)
14. *Security → Supervisor approval*: add a supervisor (name + PIN), tick *Require supervisor approval* for Positive Match.
15. Save a Positive Match → the decision shows *Awaiting supervisor approval*; approve with the PIN (a wrong PIN is refused).

## G. OpenAI (optional, 3 min — needs your API key and authorisation)
16. *Application Settings → OpenAI*: paste key → Save → **Test connection** → pick a model → tick *Enable* and *authorisation*.
17. Match Review Center → **AI evidence review** → every statement must carry citations (C1/E3/F2); costs appear under *This month*.

## H. Reports, monitoring, quit (3 min)
18. *Reports* → PDF and Word → logo, comparison table, decision, audit reference.
19. *Ongoing Monitoring → Schedule daily rescreen* → check it appears in Windows *Task Scheduler* as "AML Intelligence Monitoring".
20. *Audit Trail → Verify chain* → intact. Quit with the ⏻ button (top right).

Please note anything that fails (screenshot of the message + the redacted export from *Diagnostics*), and I can fix it.
