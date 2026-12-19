# Case overview

Case overview is the open customer's home page: legal name, case reference, status, and the fictional badge when the case is demo data.

## Sub-features

- `overview-open` shows the customer heading for the active case.
- `overview-demo` shows `DEMO — fictional` for the Konstantinou training case.
- `overview-nav` reaches the same page from the case tools after the case is active.

## How to get to it (user POV)

- On My work, choose the recent case `Alexandra Maria Konstantinou`.
- After a case is active, choose `Case overview` in the main navigation.

## Driving it with aml_verify.py

Preconditions:

- `aml_verify.py doctor --state <state>` prints `DOCTOR OK`.
- The fictional Konstantinou case exists in this run.

- **Open from My work.** Follow the My work recipe through the Recent cases button. The `h1` contains `Alexandra Maria Konstantinou` and `DEMO — fictional`.
- **Open from case tools.** With that case active, choose `Case overview`. The same heading remains. `Screening reports` and `Match review` are visible in `Main navigation`.
- **Confirm storage.** Run `aml_verify.py cases --state <state>`. Save the JSON, a snapshot, and a screenshot under `evidence/<run-id>/`. `status` is `Open` and `is_demo` is true.

## Gotchas

- `Case overview` is hidden until some case is active. If it is missing, open the recent case first and record that the navigation entry point was not yet available.
- The reference in the heading is assigned at creation (`AML-<year>-00001` on an empty run). Assert the customer name and demo badge, not a hard-coded reference, unless the `cases` output printed that reference for this run.
