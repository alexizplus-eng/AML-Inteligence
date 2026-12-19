# Cases

Cases lists the open investigations in this workspace, with the customer name, reference, status, and a visible fictional marker.

## Sub-features

- `cases-open` shows the Cases heading from the main navigation.
- `cases-demo` shows Alexandra Maria Konstantinou as a fictional open case.
- `cases-new` exposes New case from this list.

## How to get to it (user POV)

- Choose `Cases` in the main navigation.
- From an empty My work queue, choose `Browse cases`. The baseline queue is not empty, because the fictional case is already loaded.

## Driving it with aml_verify.py

Preconditions:

- `aml_verify.py doctor --state <state>` prints `DOCTOR OK`.
- The browser is on the printed `url`.

- **Open the list.** Choose `Cases` in `Main navigation`. The `h1` reads `Cases`.
- **Find the fictional customer.** The list shows `Alexandra Maria Konstantinou` and a `DEMO` badge. Run `aml_verify.py cases --state <state>` and save it with a snapshot and a screenshot under `evidence/<run-id>/`. The JSON `customer_ref` is `DEMO-CUST-0001`.
- **New case entry.** The page shows a `New case` button. Choosing it is the New case feature, not proof of this list.

## Gotchas

- `Browse cases` is absent when Recent cases already has rows. Use the `Cases` navigation button on this baseline.
- A customer with the same name in the analyst's real workspace is a different database. Doctor must already have tied `/api/meta` to this run's data directory.
