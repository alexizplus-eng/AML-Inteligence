# New case

New case records a customer for an authorised investigation. The required field is the full legal name. Creating a case writes a real row in this run's database.

## Sub-features

- `new-open` shows the New case form.
- `new-required` keeps Create case as the submit control and labels Full legal name as required.
- `new-save` stores a fictional customer and opens that case.

## How to get to it (user POV)

- Choose `New case` in the main navigation.
- On My work, choose the `New case` button in the page heading.
- On Cases, choose `New case`.

## Driving it with aml_verify.py

Preconditions:

- `aml_verify.py doctor --state <state>` prints `DOCTOR OK`.
- The browser is on the printed `url`.
- Use a fictional name that is not `Alexandra Maria Konstantinou` or `Elena Varga`, so the new row is distinguishable. Example: `Fictional Verify Customer`.

- **Open the form.** Choose `New case` in `Main navigation`. The `h1` reads `New case`. `Individual` and `Corporate entity` are visible. `Full legal name` is the required field. The submit button reads `Create case`.
- **Enter a fictional customer.** Fill `Full legal name` with `Fictional Verify Customer`. Choose `Create case`.
- **Confirm the new case.** The `h1` contains `Fictional Verify Customer`. Run `aml_verify.py cases --state <state>`. The JSON includes that name, `is_demo` false, and `status` `Open`, and still includes `DEMO-CUST-0001`. Save the JSON, a snapshot, and a screenshot under `evidence/<run-id>/`.

## Gotchas

- A duplicate name or identifier opens a warning with `Create a separate case anyway`. Do not use the Konstantinou name for this recipe.
- `Create case and analyse N report(s)` means files were attached. This recipe attaches none.
- If the connection drops, the form says `Retry this save`. Leave the form open and use that button. Do not start a second case with a new name and call it the same save.
- This row is fictional but not a demo case. Cleanup deletes the whole run directory, including this row. Evidence files stay.
