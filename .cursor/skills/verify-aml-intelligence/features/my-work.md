# My work

My work lists what is waiting in this workspace and opens a recent case, including the fictional training customer, without creating a second copy.

## Sub-features

- `work-open` shows the My work heading and the screen-a-customer steps.
- `work-recent` opens Alexandra Maria Konstantinou from Recent cases.
- `work-stored` shows that same fictional case still stored after the click.

## How to get to it (user POV)

- Open the workspace. My work is the first page.
- Choose `My work` in the main navigation.

## Driving it with aml_verify.py

Preconditions:

- `aml_verify.py doctor --state <state>` prints `DOCTOR OK`.
- The browser is on the printed `url`.
- Recent cases includes Alexandra Maria Konstantinou.

- **Open My work.** If the heading is not already My work, choose `My work`. The `h1` reads `My work`, and the page shows `Screen a customer` with `Practise one fictional case` and `Explore four similar names`.
- **Open the fictional case.** In Recent cases, choose the button named with `Alexandra Maria Konstantinou`. The `h1` contains `Alexandra Maria Konstantinou`, the reference looks like `AML-<year>-<number>`, and a badge reads `DEMO — fictional`.
- **Confirm it is the stored demo case.** Run `aml_verify.py cases --state <state>`. The JSON includes `full_name` `Alexandra Maria Konstantinou`, `customer_ref` `DEMO-CUST-0001`, and `is_demo` true. Save that output, an accessibility snapshot, and a screenshot under `evidence/<run-id>/`.

## Gotchas

- `Practise one fictional case` asks for confirmation before creating Elena Varga. This baseline has not created her. Do not accept that dialog and then call the recent-case path verified.
- A heading change made by editing the address bar is not the Recent cases entry point.
- The demo badge on screen is not enough. The `cases` output has to show `DEMO-CUST-0001` for this run's data directory.
- Launch can take a minute. Drive only after doctor passes.
