# AML Intelligence verification map

This directory is the maintained source for verifying the desktop screening workspace. Read the index before driving the app, then use the matching feature file as the recipe.

## Baseline preconditions

- Launch with `aml_verify.py launch --run-id <run-id>` from the source root. Use the printed `url`, `data`, `pid`, and `state`.
- The data directory is under `%TEMP%\aml-verify\<run-id>\data`, not under `%LOCALAPPDATA%\AML_Intelligence`.
- Doctor prints `DOCTOR OK` for that state file before any click.
- The fictional case Alexandra Maria Konstantinou, customer reference `DEMO-CUST-0001`, is already stored. Elena Varga (`DEMO-PRACTICE-02`) is not.
- Offline mode is on. The run must not download lists or open external research.
- Never drive an instance that was not started by this verification run.

## Driving conventions

- Start every recipe from the baseline state unless its preconditions say otherwise.
- Open the printed `url`. The first page is My work (`#/work`).
- Prefer button names, headings, and the `Main navigation` landmark over coordinates and tab order.
- Treat every command as literal. Keep the run id, state path, and quoted names unchanged.
- Run server commands through `.venv\Scripts\python.exe .cursor\skills\verify-aml-intelligence\scripts\aml_verify.py`.
- Do not remove proof artifacts during cleanup.

## Proof and skip reporting

- Capture the user action and the resulting state, not only the final screen.
- UI proof includes an accessibility snapshot and a screenshot with `AML Intelligence` visible.
- Stored-case proof includes the `cases` command output for the same run.
- Record the feature ID and entry point used with every artifact, in `evidence/<run-id>/notes.txt`.
- Report an unreachable path with the attempted command and the unmet precondition.
- Do not report a skipped entry point as verified through a different path.

## Feature entry contract

Each feature file starts with an H1 title and one paragraph describing the user-visible behavior. It then uses exactly four H2 sections in this order.

1. `Sub-features` lists short IDs with one line for each behavior.
2. `How to get to it (user POV)` lists every user entry point.
3. `Driving it with aml_verify.py` starts with `Preconditions:` and uses labeled bullets that pair each user action with an exact command and observable result.
4. `Gotchas` lists traps that can waste or invalidate a verification run.

## Features

- [My work](./my-work.md) opens the queue and the fictional Konstantinou case from Recent cases.
- [Cases](./cases.md) lists open investigations, including the fictional case.
- [Case overview](./case-overview.md) shows the open customer's name, reference, and demo badge.
- [New case](./new-case.md) opens the customer form and the Create case action.
- [Match review](./match-review.md) opens potential matches for the active fictional case.
