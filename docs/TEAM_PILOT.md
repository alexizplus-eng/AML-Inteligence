# Team deployment and pilot

## Install or upgrade

Close all earlier instances. Back up the entire application data directory and any separate key using the existing recovery procedure. Launching the updated application migrates its database to schema 10. Old applications cannot open that schema. For rollback, use the matching pre-upgrade data copy and application together.

For an isolated Windows demonstration, extract the portable ZIP into a short path such as C:\AML-Demo. Run **Start demo.bat**. It uses a separate demonstration data folder, switches off automatic downloads, and does not require an API key. Use **Start AML Intelligence.bat** to open the regular desktop workspace. The portable and installed programs otherwise share the same per-user data location.

The offline Windows installer creates a separate versioned folder under LocalAppData\Programs with desktop and Start menu shortcuts. Exceptionally long profile paths use a shorter versioned folder under LocalAppData. It is unsigned. Use an approved distribution channel and check the package hash. To remove the offline installation, close the app and remove only its versioned program folder and shortcuts. Keep the separate data directory. The regular web launcher is a local preview.

## Run a team pilot

1. Put one web application process on a managed server with local database storage. Use the HTTPS deployment instructions in docs/DEPLOYMENT.md. All users connect to the same web address. Never open the SQLite database from a shared drive or run separate desktop copies for a shared queue.
2. Create named accounts for analysts, reviewers and administrators. Require MFA. Use individual reviewer credentials and configure the review policy before starting. The web application is a shared case workspace. Roles limit actions, and case assignment organizes work. Assignment alone does not restrict case visibility.
3. Start with a few analysts using fictional reports. Confirm sign-in, claiming unassigned work, returning a decision, source failures, backup recovery and logout. Review performance on representative workloads before inviting the entire group.
4. In My work, select Unassigned and select Assign to me. If someone else just took it, refresh. Drafts are private per signed-in analyst. Reopen a record when another analyst saves a newer decision. A reviewer should open the latest decision before signing off.
5. Check list dates and coverage every day. After a failed refresh, cached hits remain visible with incomplete coverage. After the source recovers, monitoring compares against the last successful run for that source. Review historical exceptions before relying on old clearances.
6. Before real customer work, obtain organisational approval and measure the release on authorised anonymised exports with independently labelled expected hits. Check false negatives, extra hits, field accuracy, older layouts, scanned pages, transliterations and review outcomes. Reconcile exceptional cases against original records.

## Enable Ask GPT

An administrator configures the OpenAI API key under Settings or through the server's OPENAI_API_KEY secret. Use Test connection, select a model that supports the Responses API, enter its current token rates and a monthly budget, then enable AI and confirm authorisation. Leave offline mode off for live questions. Do not send the key in chat.

Ask GPT is for general questions. It sends the reviewed text with fixed instructions. It has no automatic access to case files, reporting tools or live lists. No chat transcript is saved to the application database. The current tab retains up to eight exchanges until cleared, reloaded or signed out. A follow-up includes the last exchange only when explicitly selected. The audit trail records a digest and usage metadata. Some sensitive patterns are blocked, but names and confidential details must still be removed manually. Verify all answers against authoritative sources and team policy.

The separate AI evidence review in Review hits uses its own disclosure. The application estimates cost from the rates configured by the administrator. Check actual billing separately. All critical manual workflows and the local guide work with Ask GPT disabled.
