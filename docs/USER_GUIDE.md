# AML Intelligence 2.5.1

## Opening the app and resuming a case

Open **Start AML Intelligence.bat** once. Choose **Cases** to resume a saved case by reference. In **Screening reports**, check the existing files before adding any missing report.

If the connection drops, leave the form open. After the connection returns, select **Retry this save** on the same form with the same customer details. The app checks whether it already saved that submission and continues with the selected reports. Check the report list when processing ends.

If the service has stopped, reopen the launcher. Check **Cases** for the saved case before starting again. Keep the old window open until you have checked any unsaved edits against the saved profile. Closing a form discards unsaved edits and file selections.

Close a single window with **X**. The power button stops the desktop service for every window.

## Start a screening

1. Open a case or select a customer. Check the name and date of birth against the customer file. Cached list checks start locally. A missing, incomplete or expired list needs attention.

2. Select **ID and photos** if an original is available. You can upload both sides, a passport or another identity document. Check every suggested value against the image before applying it. Correct any OCR spacing, date order and transliteration errors. Applying new details can reopen earlier decisions.

3. Review the search terms and destinations before allowing a public search. Search results are leads. Open each relevant source and verify the person, dates and context.

4. Upload the screening report. Look for corroborating identifiers first. A name alone scores 1 out of 4. Supporting details raise agreement to 2, one strong identifier to 3, and two or more to 4. Zero means no reliable agreement. These grades measure agreement. They do not predict the probability of a match. Contradictions still need investigation.

5. Check the original pages, parents and historical dates. Someone born in 2002 was about 7–8 in 2010. Check whether the named person was the official, a relative, a witness or a victim. A missing birth date, an age estimate and a photograph cannot establish identity or justify exclusion by themselves.

6. Record the decision, reasons and references. Submit for approval if prompted. Reopen any incorrect exclusion under **Rules, history and overrides**. Download the record’s evidence report or choose **Potential and confirmed matches** for a focused report. A filtered report can omit unresolved records. Complete the outstanding checks before closing.

## Optional AI evidence review

Choose **Record decision**, then **AI evidence review**. Read the proposed disclosure before sharing anything. The model reviews only the submitted evidence and must cite the supplied source keys. The app counts comparable fields cited on both sides. A high citation count does not prove that the interpretation is correct. Check each observation against the original. The agreement grade uses the recorded identifiers, independently of the model. A record sent for AI interpretation requires human review and cannot be automatically excluded.

## Administrator controls

**Security and review policy** includes **Screening and automatic exclusions**. Automatic exclusion starts disabled. Enable it only for an approved permanent national identifier scheme. A reviewer must independently verify the customer original and report source. The rule requires a reliable full birth date conflict and distinct permanent national numbers of the same scheme. It rejects weak comparisons, report extraction warnings, sensitive roles, open tasks, drafts, prior decisions, missing checks and mixed evidence. Existing approval rules still apply. The rule handles individual records. It never confirms a positive match or closes a case automatically.

Open a low-risk individual case. In **Identity and public checks**, choose **Verify sources for automatic exclusions**. Enter the authority and reference for the customer, then verify the independent official report. Check every relevant date, identifier and record boundary before confirming. Recheck after changes. Public searches required by policy must be current within 24 hours. Every official list must be current and complete. Search silence cannot establish a different identity.

ID attachments and photos are encrypted in the case database. Access to the files is logged. **Review expired copies** removes eligible attachments in closed cases after confirmation. Separate procedures are needed for backups, exports, derived fields and audit history. Public photos must be added by an authorised user with an HTTPS source URL. The local image comparison detects similar copies of a photo and does not identify a face.

OCR depends on installed Windows or Tesseract language packs. The optional local model uses a locally installed Ollama model. Review the extraction even if the scan looks clear. Web providers require internet access and some require separate API keys. No credentials are included. Customer identifiers and photos are excluded from generated customer search terms. Confirm that your organisation permits each destination and the data shown before authorising a search.

## Open a case with many hits

Close the previous version and use the same Windows account and workspace. Open **Cases**, select the customer and choose **Review matches**. You can reopen an existing import directly. Keep the original file and check the case reference.

After a successful PDF import, open **Match review** to return to the screening summary at any time. The counts show records, including records in collapsed groups. Each record keeps its own source and review history.

1. Start with **Review first**. Choose **Compare** to check the customer and the listed person side by side. Open the page reference and verify each matching or conflicting value. Select **Screening summary** to return.
2. Check **Risk flags** even when the dates look unlikely. A person born in 2002 would have been seven or eight in 2010. Read the source to see whether the position belonged to a relative. The summary distinguishes an appointment from a publication date where the report makes that distinction clear.
3. Open **Differences** to check conflicting details. A shared given name can hide a different family name. A spelling variant may also explain a difference. A phrase such as “son of” does not always identify which parent is meant.
4. Expand **Name only** to inspect similar records individually or use **Review a group** to request evidence. No decision is copied just because two names look alike.
5. **Positive matches** contains confirmed identities. **Excluded** contains completed exclusions. Check outstanding records before closing the case.

Use **Check ID document** for an optional scan. Select the document type and the language printed on the document. Choose **Add file**, verify the extracted fields against the original, tick the fields to apply and confirm. **Use verified fields and recheck** updates the comparison. Earlier decisions may reopen.

For Google research, an administrator can save the Serper key and enable **Google via Serper** under **API management → Research connectors**. Offline mode must be off. Review the search terms after import or choose **Check Google**. Cancel to send nothing. Approval covers up to eight displayed queries at a time. The service may charge per query. Check the remaining count for additional batches. Identical queries are reused for the same unchanged case within 24 hours.

Open each relevant link to verify the original source. Links are unverified leads. A shared name plus a detail such as a country or dated role can bring a record back into **Review first**. An empty or unavailable search cannot clear anyone. Google report searches are separate from any customer research required by policy.

Choose **All review tools** for the detailed queues. **Matches** lists potential and confirmed identities. Select a record to compare it with the customer, or a page to see the original. Select **View table** to return. Full name only means a normalized name or alias agrees without enough corroboration.

**Other checks** groups name-only leads, different details and open reviews. **Priority** is a filter across the open records, including sensitive wording and possible page-boundary problems. These counts overlap with the other tabs. Check the original listing and any risk flags. A listed country alone cannot establish citizenship.

**Review a group** lets you select a set of records and document the evidence needed once. Under Request evidence, choose a group, select the relevant records, write the follow-up, confirm and save. This records an internal request against each selected record. It sends nothing and keeps all affected records open.

**Check birth dates** helps when a second trusted source has verified dates for many listed people. Download the template, keep it in approved storage and keep all reference columns intact. Fill in Birth_date as YYYY-MM-DD and Source as the supporting document and page. Leave both blank when unknown. Save as a UTF-8 CSV, preview the comparisons and confirm only after checking each date. The app uses unique provider references. Review records with absent or ambiguous references individually. Never substitute a report date, listing date, source date, or customer birth date for a listed person's birth date.

**Submit exclusions** appears only for eligible unchanged previous exclusions or specific, unambiguous date differences. Check the original evidence for each selected person. A date discrepancy can be an error. Verify independent evidence, select each supported exclusion, cite the source and justify the decision. Required supervisor approvals remain in force. A bulk action cannot confirm a Positive Match. Evidence changes and open drafts can block a group action. Refresh and review the current case first.

**Export matches** saves an Excel file with potential and confirmed identities. Choose **All review leads including name matches** in Reports for a broader list. In **Reports**, select **Positive Matches only** for approved confirmations. A limited report still shows any outstanding work across the case. A short or empty list does not close the case.

## Start with a fictional case

Open **Start demo.bat** in the extracted portable folder or choose **Fictional training case** in the Windows Start menu after installation. This opens a separate training workspace. Leave real customer information out of it.

Choose **Practise one fictional case** on My work. Check Elena Varga’s passport number and date of birth against page 1. Decide what the identifiers support, cite the source and explain your judgement. Return to the case, export the report and practise closing it.

Next try **Explore four similar names**. One record has a matching passport. Another has only a birth year and supporting details. Two more need follow-up. The exercise includes a split across pages, a conflicting date, and an incomplete record. Leave uncertain identities open. Reopening an exercise preserves your progress.

## Work on a case

**1. Start or resume.** Open My work. Select a recent case, search with Ctrl+K, or choose New case. Check the name and case reference at the top before entering information. Choose Assign to me to take unassigned work in the team queue.

**2. Check the customer.** Select Individual or Corporate entity. If you have an account number, load the customer from the register. Compare the details with the authorised customer file. Use More customer details to add aliases or other relevant fields. Leave unknown fields blank.

**3. Add a report.** Choose or drop a PDF. Check the report belongs to the customer before using any details from it. Create case saves the customer and starts analysis if a file is attached. To return later, choose Cases, open the customer and select Screening reports.

**4. Check extraction.** Compare page counts, record counts and warnings with the source. Open the original and check any uncertain text or scanned pages. For a missed entry, choose Add candidate manually and cite the page. A blank extraction does not establish that the screening was clear.

**5. Compare the records.** Open Match review. The customer is on the left of the comparison and the listed person or business is on the right. Select a page number to see the source. All fields shows the full comparison. Correct values requires a reason. Corrections can return a decision to review.

**Possible Match** means the available evidence warrants investigation. A strong identifier or a high provider score alone cannot make the final decision.

**Positive Match** means an analyst verified the identity, recorded a reason and obtained any required approval. Identity confirmation alone says nothing about the appropriate action for that customer. Follow your department’s escalation process.

**Other checks** contains missing evidence, contradictions, referrals, returned work and approvals. **Excluded** contains effective false positives. Check both the unresolved count and Other checks. Similar names can belong to different people. Repeated entries with the same report reference remain individually accessible.

**6. Investigate.** From the case, open Further checks or Sanctions. Look at source dates and coverage. Record unavailable sources and outstanding requests. Use Research to see public leads or manual links. Verify the original publication before marking it verified. Follow the disclosure prompt before sending information outside the application. Simulated links in training are examples.

**7. Record a decision.** Select Record decision, give a specific reason and choose the evidence references. A positive match needs a reference. Use Exclude, escalate or defer for other outcomes. Record the follow-up action for unresolved records. Wait for Draft saved before leaving. Saving a draft leaves the decision open. Save decision records the signed-in analyst’s action.

**8. Complete the case.** Address returned decisions, obtain required independent approval and finish follow-up tasks. Review the case summary. In Reports, check the selected case, export scope, unresolved items and file format. Save the report in the approved location. Back in the case, choose Closed from the status menu and confirm. If no records were detected, document the original-page review. To amend a closed case, change its status to In review first.

## When something goes wrong

**A report failed.** Check which files were accepted and retry only the missing files. If a scan cannot be read, use the original or request a better copy.

**A source is unavailable.** Check the last successful date. Use the publisher’s manual link where automated access is restricted. Import an authorised saved page or PDF through Regulatory news. A failed or outdated check stays open.

**Someone changed the case.** Keep your notes, reload the case and review the current decision before saving. If you see Unsaved draft, retry while the record is open.

**You cannot find a tool.** Open All tools or press Ctrl+K. Search for client criteria, ownership, monitoring, bulk screening, reporting or settings. Available actions depend on your role. Choose Guide for help. Optional AI analysis needs configuration and authorisation. Always review the source yourself.

**For real work.** Start AML Intelligence.bat opens the regular desktop workspace. Use the team web address provided by your administrator for shared work. The portable and installed programs use the same normal per-user data location. Back up the data and recovery key before changing versions. Keep exports and backups within approved storage.
