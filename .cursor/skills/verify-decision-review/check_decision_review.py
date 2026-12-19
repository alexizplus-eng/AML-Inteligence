"""Four-eyes decision review: exhaustive model plus the real save_decision and review_decision.

One command from the source root:

    .venv\\Scripts\\python.exe .cursor\\skills\\verify-decision-review\\check_decision_review.py

Exit 0 means the intact model has no violation, the broken models do, and the
real functions reject self-approval, a stale save, and a review of a decision
that is no longer the latest. Java and TLA+ TLC are not installed here, so this
checker is the one the repo can run.
"""
from __future__ import annotations

import sys
import tempfile
from collections import deque
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "backend"))

ACTORS = ("Ada", "Sam")
MAX_DECISIONS = 3

# services.py save_decision reads the latest id before the transaction (around
# line 867) and reads it again inside the transaction (around line 878).
# review_decision refuses a supervisor who is the analyst (around line 1159)
# and refuses any id that is not the latest row still awaiting approval
# (around lines 1144 and 1164).


def initial():
    return ("open", (), ())  # phase, decisions, inflight


def latest_id(decisions):
    return decisions[-1][0] if decisions else None


def start_save(state, actor, expected, _flags):
    phase, decisions, inflight = state
    if phase != "open" or any(item[0] == actor for item in inflight):
        return None
    current = latest_id(decisions)
    if expected != current:
        return None
    inflight = inflight + ((actor, "save", current),)
    return (phase, decisions, inflight)


def commit_save(state, actor, flags):
    phase, decisions, inflight = state
    mine = [item for item in inflight if item[0] == actor and item[1] == "save"]
    if phase != "open" or not mine:
        return None
    seen = mine[0][2]
    rest = tuple(item for item in inflight if item is not mine[0])
    current = latest_id(decisions)
    if seen != current and not flags.get("skip_recheck"):
        return (phase, decisions, rest)
    if len(decisions) >= MAX_DECISIONS:
        return (phase, decisions, rest)
    new_id = (decisions[-1][0] + 1) if decisions else 1
    row = (new_id, actor, "awaiting", seen, None)
    return (phase, decisions + (row,), rest)


def start_review(state, supervisor, decision_id, flags):
    phase, decisions, inflight = state
    if phase != "open" or any(item[0] == supervisor for item in inflight):
        return None
    row = next((item for item in decisions if item[0] == decision_id), None)
    if row is None or row[2] != "awaiting" or decision_id != latest_id(decisions):
        return None
    if supervisor == row[1] and not flags.get("skip_self"):
        return None
    inflight = inflight + ((supervisor, "review", decision_id, row[2]),)
    return (phase, decisions, inflight)


def commit_review(state, supervisor, flags):
    phase, decisions, inflight = state
    mine = [item for item in inflight if item[0] == supervisor and item[1] == "review"]
    if not mine:
        return None
    decision_id, seen_status = mine[0][2], mine[0][3]
    rest = tuple(item for item in inflight if item is not mine[0])
    row = next((item for item in decisions if item[0] == decision_id), None)
    if (
        row is None
        or decision_id != latest_id(decisions)
        or row[2] != "awaiting"
        or row[2] != seen_status
    ):
        return (phase, decisions, rest)
    if supervisor == row[1] and not flags.get("skip_self"):
        return (phase, decisions, rest)
    updated = tuple(
        (item[0], item[1], "approved", item[3], supervisor) if item[0] == decision_id else item
        for item in decisions
    )
    return (phase, updated, rest)


def violations(state):
    _phase, decisions, _inflight = state
    found = []
    for decision_id, author, status, based_on, reviewer in decisions:
        if status == "approved" and reviewer == author:
            found.append(("self_approval", decision_id, author))
        previous = decision_id - 1 if decision_id > 1 else None
        if based_on != previous:
            found.append(("stale_save", decision_id, based_on, previous))
    ids = [item[0] for item in decisions]
    if ids != list(range(1, len(ids) + 1)):
        found.append(("id_gap", ids))
    return found


def explore(flags):
    start = initial()
    seen = {start}
    queue = deque([start])
    bad = []
    while queue:
        state = queue.popleft()
        problem = violations(state)
        if problem:
            return problem
        phase, decisions, inflight = state
        for actor in ACTORS:
            proposals = []
            current = latest_id(decisions)
            for expected in {None, current, 0, 1, 2, 3}:
                proposals.append(start_save(state, actor, expected, flags))
            proposals.append(commit_save(state, actor, flags))
            for decision_id in range(1, MAX_DECISIONS + 1):
                proposals.append(start_review(state, actor, decision_id, flags))
            proposals.append(commit_review(state, actor, flags))
            for nxt in proposals:
                if nxt is not None and nxt not in seen:
                    seen.add(nxt)
                    queue.append(nxt)
        if phase == "closed":
            continue
    return None


def model_section():
    errors = []
    if explore({}) is not None:
        errors.append("intact model found a violation")
    if explore({"skip_self": True}) is None:
        errors.append("removing the same-person check did not fail")
    if explore({"skip_recheck": True}) is None:
        errors.append("removing the in-transaction recheck did not fail")
    return errors


def real_section():
    from aml_intel.services import Invalid, Services
    from aml_intel.storage.db import CURRENT_ACTOR

    errors = []
    rationale = "Fictional identifiers differ from the customer file."
    with tempfile.TemporaryDirectory(prefix="aml-four-eyes-") as tmp:
        svc = Services(Path(tmp))
        case = svc.create_case(
            {"subject_type": "individual", "full_name": "Fictional Review Subject", "dob": "1990-01-02"},
            is_demo=True,
            allow_duplicate=True,
        )
        cid = case["id"]
        kid = svc.add_manual_candidate(cid, "Fictional Listed Person")["id"]
        svc.add_supervisor("Ada", "123456")
        svc.add_supervisor("Sam", "123456")
        svc.set_four_eyes(True, ["False Positive", "Positive Match"], risk_based=False)

        token = CURRENT_ACTOR.set("Ada")
        try:
            saved = svc.save_decision(
                cid, kid, "False Positive", rationale, references=["Fictional page 1"],
                expected_decision_id=None,
            )
        finally:
            CURRENT_ACTOR.reset(token)
        first_id = saved["decision"]["id"]
        if saved["decision"]["review_status"] != "Awaiting supervisor approval":
            errors.append("first decision was not waiting for a second person")
            return errors

        try:
            svc.review_decision(cid, first_id, "Ada", "123456", "Approved")
            errors.append("the analyst who saved the decision was able to approve it")
        except Invalid as exc:
            if "Four-eyes" not in str(exc):
                errors.append(f"self-approval failed for a different reason: {exc}")

        try:
            token = CURRENT_ACTOR.set("Sam")
            try:
                svc.save_decision(
                    cid, kid, "False Positive", rationale, references=["Fictional page 1"],
                    expected_decision_id=None,
                )
                errors.append("a stale expected decision id was saved")
            except Invalid:
                pass
            finally:
                CURRENT_ACTOR.reset(token)
        except Exception as exc:  # noqa: BLE001 — surface unexpected setup failures
            errors.append(f"stale save raised {type(exc).__name__}: {exc}")

        token = CURRENT_ACTOR.set("Ada")
        try:
            second = svc.save_decision(
                cid, kid, "False Positive", rationale + " Reloaded.", references=["Fictional page 1"],
                expected_decision_id=first_id,
            )
        finally:
            CURRENT_ACTOR.reset(token)
        second_id = second["decision"]["id"]
        try:
            svc.review_decision(cid, first_id, "Sam", "123456", "Approved")
            errors.append("a superseded decision was approved")
        except Invalid:
            pass
        reviewed = svc.review_decision(cid, second_id, "Sam", "123456", "Approved", "Checked the fictional page.")
        if reviewed["decision"]["review_status"] != "Approved":
            errors.append("the other supervisor could not approve the latest decision")
        if reviewed["decision"]["analyst"].casefold() == "sam":
            errors.append("the approving supervisor was also the analyst on the latest decision")
        conn = getattr(svc.db._local, "conn", None)
        if conn is not None:
            conn.close()
            svc.db._local.conn = None
    return errors


def main():
    problems = []
    problems.extend(model_section())
    problems.extend(real_section())
    if problems:
        print("FAIL")
        for item in problems:
            print(f"- {item}")
        return 1
    print("PASS four-eyes model and real save_decision/review_decision")
    print("Intact model: no self-approval and no stale save.")
    print("Broken model without the same-person check: finds self-approval.")
    print("Broken model without the in-transaction recheck: finds a stale save.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
