---
name: verify-aml-intelligence
description: Drive AML Intelligence's desktop screening workspace on an isolated fictional demo and prove My work, Cases, case overview, New case, and Match review. Use when a change touches the local web UI, case open path, demo workspace, or session token, and before claiming that screening behavior works.
---

# Verify AML Intelligence

AML Intelligence is a local screening workspace. The user-facing surface for this skill is the desktop web UI served by the source tree (`START_AML.bat` / `backend/launcher.py`). Web-account mode (`START_WEB.bat`) and the packaged executable are separate surfaces; do not treat a pass here as proof of those.

Verification always uses a disposable data directory and fictional demo records. Never point it at `%LOCALAPPDATA%\AML_Intelligence` or `%LOCALAPPDATA%\AML_Intelligence_Demo_2_3`. Those folders are the analyst's real workspace and the shared rehearsal. `launcher.py` also takes a single-instance lock; this skill does not call it.

Two verification runs can exist at once only when each has its own `--run-id`, port, and data directory. Do not drive an instance this run did not start.

## Launch

From the source root (`Source`, the folder that contains `backend` and `.venv`):

```
.venv\Scripts\python.exe .cursor\skills\verify-aml-intelligence\scripts\aml_verify.py launch --run-id <run-id>
```

`<run-id>` is a new short token such as `my-work-1`. The command prints `READY` with `url`, `data`, `pid`, and `state`. Ready means the desktop server is accepting requests, offline mode is on, and the fictional case for Alexandra Maria Konstantinou (`DEMO-CUST-0001`) is already stored. The first start can take up to a minute while that case and its fictional PDF are created.

The session token stays in the `state` JSON file. The UI reads it from the page. API checks send it as `X-AML-Token`. Do not copy the token into the skill, a commit, or a proof summary.

If `.venv\Scripts\python.exe` is missing, run `INSTALL_WINDOWS.bat` once from the source root, then launch again. Do not start `START_AML.bat`, `START_DEMO.bat`, or `START_WEB.bat` for this proof.

## Doctor

```
.venv\Scripts\python.exe .cursor\skills\verify-aml-intelligence\scripts\aml_verify.py doctor --state <state>
```

Run doctor before driving, and again whenever the page looks stale. It must print `DOCTOR OK`. It checks that the recorded pid is still this `aml_verify.py serve` process, `/api/health` reports version `2.5.1`, the index page is this run's desktop session, `/api/meta` points at this run's data directory with offline mode on, and the fictional Konstantinou case is present. A failure means this instance is not worth driving.

## Drive

Open `<url>` in the browser. The hash route `#/work` is My work, which is also the default page. Prefer the button's visible name over coordinates.

The helper's read-only case list is the same `/api/cases` payload the page uses:

```
.venv\Scripts\python.exe .cursor\skills\verify-aml-intelligence\scripts\aml_verify.py cases --state <state>
```

Use it to confirm a stored case after a click. It is not a substitute for the click.

Stable handles:

- Navigation is the `Main navigation` landmark. Everyday buttons are `My work`, `New case`, `Cases`, and `Customers`. `Case overview`, `Screening reports`, and `Match review` appear only after a case is active.
- Page title is the `h1`.
- My work includes `Recent cases`. Each recent case is a button whose name includes the customer name and the word `Fictional`.
- `Practise one fictional case` calls `confirm()` when that practice case does not exist yet. This launch does not preload Elena Varga. Do not accept a browser dialog to create her during a proof unless the feature file says to. Report the dialog as a blocker instead of bypassing it.
- `New case` shows `Create case`. The required field label is `Full legal name`.

## Evidence

Write proof under `.cursor/skills/verify-aml-intelligence/evidence/<run-id>/`. Capture the action and the resulting state.

- A UI proof needs an accessibility snapshot and a screenshot that shows `AML Intelligence` plus the customer or page you exercised.
- A stored-case proof needs the `cases` command output saved next to that snapshot, including `is_demo`, `customer_ref`, and `full_name`.
- Record the feature id and the entry point in `notes.txt`.
- Do not treat a health check, a hash change you typed by hand, or a test-only setter as the proof.

Offline mode is on for this instance, so sanctions refresh and external research are not reached. Do not describe a skipped network call as verified. Watch the `cases` output and the data directory path to confirm the run did not write into the analyst's LocalAppData folders.

## Cleanup

```
.venv\Scripts\python.exe .cursor\skills\verify-aml-intelligence\scripts\aml_verify.py cleanup --state <state>
```

Cleanup kills only the pid recorded for this run, after checking that its command line is `aml_verify.py serve` for this data directory. It then deletes that run directory. It does not delete `evidence/<run-id>/`. After cleanup, confirm the evidence files are still there and the pid is gone. Never kill `python.exe` by name.

## Helpers

`scripts/aml_verify.py` is the only helper. Subcommands are `launch`, `doctor`, `cases`, and `cleanup`. `serve` is the child process launch starts; do not run it yourself.
