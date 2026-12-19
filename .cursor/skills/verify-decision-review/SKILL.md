---
name: verify-decision-review
description: Prove that an AML Intelligence screening decision which needs a second person cannot be approved by the analyst who recorded it, and that a review cannot approve a decision that is no longer the latest one waiting. Use when a change touches save_decision, review_decision, review_reason, or the four-eyes setting in backend/aml_intel/services.py.
---

# Verify decision review

A screening decision that the four-eyes policy sends to a second person must not be approved by the analyst who recorded it. A review must also fail when that decision is no longer the latest row waiting for approval. If either check is skipped, an analyst can sign their own match decision, or a supervisor can approve a decision that a newer one already replaced, and the case can move on as if someone else had accepted it.

The check covers `save_decision`, `review_decision`, `review_reason`, and `set_four_eyes` in `backend/aml_intel/services.py`. Last confirmed against commit `9b19e3f01c10abb34c8f72a0edee27d769b51fc3`. Move that commit forward only after you re-read those functions and confirm this skill still describes them.

## When a change touches this code

Run the check from the source root:

```
.venv\Scripts\python.exe .cursor\skills\verify-decision-review\check_decision_review.py
```

Exit 0 prints `PASS`. Anything else is a failure. Do not weaken the property to make it pass, and do not change product code unless the user asked for a product change.

Java and TLA+ TLC are not installed on this machine. The checker is a small explicit-state model of the same two steps the functions take, plus direct calls to those functions on a temporary fictional case. Python is already required to run AML Intelligence.

## What the model treats as one step

`save_decision` reads the latest decision id before its transaction (`services.py` around the `expected_decision_id` check) and reads it again inside the transaction before inserting a row. Those are two steps. Another save can land between them. The second read is what rejects the stale form.

`review_decision` refuses to start unless the id is the latest decision and its status is `Awaiting supervisor approval`. It refuses a supervisor whose name matches `decisions.analyst`. Inside the transaction it reads the latest row again and updates `review_status` only if that row is still the same waiting decision.

The model uses two people, Ada and Sam, and at most three decisions on one open candidate. A save that needs a second person always stores status `awaiting`. The intact model must report no violation. A copy with the same-person check removed must find self-approval. A copy with the in-transaction recheck removed must find a save whose `based_on` id is not the previous decision.

## What the real functions must do

On a temporary database, not the analyst's data folder:

- Four-eyes is on for `False Positive` and `Positive Match`, with risk-based sampling off, so the outcome is not random.
- Ada records a false positive with `expected_decision_id` empty. The stored review status is `Awaiting supervisor approval`.
- Ada's own supervisor PIN cannot approve it. The error text contains `Four-eyes`.
- Sam cannot save over that row while still claiming `expected_decision_id` is empty.
- Ada can save a newer decision that names the first id. Sam cannot approve the first id after that. Sam can approve the newer id. The analyst on that newer row remains Ada.

## How to tell a real bug from a modeling error

A real bug is a `FAIL` line from the real-function section, or a product path that now approves a decision the sentences above forbid. A modeling error is an intact-model failure while the real functions still reject those three calls. Fix the model so its steps still match the two functions, and say which lines you re-read. Do not change `services.py` to satisfy the model.

## Bounds

The pass covers one open candidate, two named people, and at most three decisions. It does not cover PIN lockout, evidence-revision conflicts, clearance reuse, the risk-based random sample, case closure, or web-session roles. A pass is not a proof of the whole screening workflow.

## After a change that skipped this check

If `save_decision` or `review_decision` changed after `9b19e3f01c10abb34c8f72a0edee27d769b51fc3` and this check was not run, use `/maintain-formal-verification-skill` before treating the old pass as current.
