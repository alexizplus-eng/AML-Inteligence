"""One classification for the case overview, comparison, work queue and exports."""

FINAL = {'Positive Match', 'False Positive'}


def review_state(assessment, decision):
    """Separate evidence for review from recorded, effective decisions."""
    d = decision or {}
    outcome = d.get('decision')
    status = d.get('review_status')
    key = ((assessment or {}).get('preliminary') or {}).get('key')
    if status == 'Returned to analyst':
        return dict(group='followup', label='Returned', complete=False,
                    next='Read the reviewer’s comments in the decision history and revise your decision.')
    if status == 'Awaiting supervisor approval':
        return dict(group='followup', label='Awaiting approval', complete=False,
                    next='A different authorised reviewer must review the evidence and decision.')
    if outcome in FINAL and status in ('Approved', 'Not required') and d.get('analyst') and (d.get('rationale') or '').strip():
        positive = outcome == 'Positive Match'
        return dict(group='matches' if positive else 'excluded', label=outcome, complete=True,
                    next='Follow the escalation procedure for a confirmed identity.' if positive else
                    'Exclusion recorded. Review again if new evidence becomes available.')
    if outcome == 'Possible Match':
        return dict(group='matches', label='Possible Match', complete=False,
                    next=d.get('follow_up') or 'Collect independent evidence and revisit this decision.')
    if outcome == 'Escalated':
        return dict(group='followup', label='Escalated', complete=False,
                    next=d.get('follow_up') or 'Track the referral and record the outcome when available.')
    if outcome in ('Insufficient Information', *FINAL):
        return dict(group='followup', label='Needs evidence', complete=False,
                    next=d.get('follow_up') or 'Check the original source and document the outstanding evidence.')
    if key in ('strong', 'possible'):
        return dict(group='matches', label='Possible Match', complete=False,
                    next='Check the matching identifiers against the original report and customer records before deciding.')
    if key == 'conflicting':
        return dict(group='followup', label='Conflicting details', complete=False,
                    next='Verify the difference against both originals. A contradiction alone cannot clear the record.')
    return dict(group='followup', label='Needs evidence', complete=False,
                next='Request missing identifiers or escalate. A name alone cannot establish or exclude identity.')


def open_decisions(conn, case_id):
    """Use the latest decision for each active record. Superseded records stay in history."""
    from .security.crypto import decrypt_json
    rows = conn.execute("""SELECT k.id,d.decision,d.review_status,d.analyst,d.data FROM candidates k
        LEFT JOIN decisions d ON d.id=(SELECT MAX(id) FROM decisions WHERE candidate_id=k.id)
        WHERE k.case_id=? AND k.state='active'""", (case_id,)).fetchall()
    return [r['id'] for r in rows if not review_state(None, {**dict(r), **(decrypt_json(r['data']) if r['data'] else {})})['complete']]
