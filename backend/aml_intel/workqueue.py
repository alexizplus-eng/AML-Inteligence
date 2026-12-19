"""'My work': one list of everything waiting for the signed-in person, each item with a status and the next action.

Status words have one meaning everywhere in the application:
  not_started — nothing done yet           (grey)
  in_progress — work started               (blue)
  attention   — waiting for you            (amber)
  risk        — a real risk or a failure   (red)
  done        — completed by a person      (green)
Target dates are the team's internal targets, set by people. They are not legal deadlines.
"""
from collections import defaultdict
from datetime import date, datetime, timezone

from .storage.db import analyst


def _days_since(ts):
    try:
        d = datetime.fromisoformat(str(ts).replace('Z', '+00:00'))
        if d.tzinfo is None:
            d = d.replace(tzinfo=timezone.utc)
        return max(0, (datetime.now(timezone.utc) - d).days)
    except (TypeError, ValueError):
        return None


def _same(a, b):
    return bool(a) and bool(b) and str(a).casefold() == str(b).casefold()


def build(svc, news=None, ubo=None, me=None, reviewer=False):
    me = me or analyst()
    today = date.today().isoformat()
    items, team = [], {}
    cases = [c for c in svc.list_cases() if c['status'] != 'Closed']
    # Avoid loading every document, decision history and draft on every queue refresh.
    from .security.crypto import decrypt_json
    from . import triage
    by_case = defaultdict(list)
    for r in svc.db.query("""SELECT k.case_id,k.id,d.decision,d.analyst,d.review_status,
            CASE WHEN d.review_status='Awaiting supervisor approval' THEN d.data END AS review_data,
            CASE WHEN d.id IS NULL OR d.decision='Pending Review' THEN k.data END AS hit_data
            FROM candidates k JOIN cases c ON c.id=k.case_id
            LEFT JOIN decisions d ON d.id=(SELECT MAX(id) FROM decisions WHERE candidate_id=k.id)
            WHERE k.state='active' AND c.status!='Closed'"""):
        by_case[r['case_id']].append(r)
    for c in cases:
        owner = c.get('assignee')
        ks = by_case[c['id']]
        pending = [k for k in ks if k['hit_data'] is not None]
        returned = [k for k in ks if k['review_status'] == 'Returned to analyst']
        awaiting = [k for k in ks if k['review_status'] == 'Awaiting supervisor approval']
        overdue = bool(c.get('target_date') and c['target_date'] < today)
        t = team.setdefault(owner or '(unassigned)', dict(name=owner or '(unassigned)', cases=0, hits=0, overdue=0))
        t['cases'] += 1; t['hits'] += len(pending); t['overdue'] += overdue
        base = dict(case_id=c['id'], case_ref=c['ref'], name=c['profile'].get('full_name'), is_demo=c['is_demo'], assignee=owner,
                    risk_level=c.get('risk_level'), target_date=c.get('target_date'), overdue=overdue, age_days=_days_since(c['created_at']))
        mine = _same(owner, me)
        if mine or not owner:
            if returned:
                items.append(dict(base, kind='returned', status='attention', title=f'{len(returned)} decision(s) returned to you by the reviewer',
                                  action='Open', link=f"match/{c['id']}?c={returned[0]['id']}", sort=0))
            if pending:
                active = [dict(decrypt_json(k['hit_data']), id=k['id']) for k in pending]
                checks = [svc.clearances.find(c['profile'], k) for k in active]
                leads = sum(triage.assess(c['profile'], k)['state']['group'] == 'matches' for k in active)
                reusable = [v for v in checks if v and v['status'] == 'unchanged']
                changed = [v for v in checks if v and v['status'] == 'changed']
                detail = []
                if reusable:
                    detail.append(f'{len(reusable)} cleared before, listed record unchanged')
                if changed:
                    detail.append(f'{len(changed)} previous clearance(s) need individual review')
                link = f"match/{c['id']}"
                if len(pending) == 1:
                    link += f"?c={pending[0]['id']}"
                elif not leads:
                    link += '?queue=followup'
                items.append(dict(base, kind='hits', status='risk' if overdue else 'attention' if ks and len(pending) < len(ks) else 'not_started',
                                  title=f'{leads} shortlisted · {len(pending)-leads} other checks pending', detail=' · '.join(detail) or None,
                                  action='Review shortlist' if leads else 'Review other checks', link=link,
                                  reusable=len(reusable), unassigned=not owner, sort=1 if mine else 3))
            elif not ks:
                has_report = bool(svc.db.one('SELECT 1 FROM documents WHERE case_id=?', (c['id'],)))
                items.append(dict(base, kind='empty', status='attention' if has_report else 'not_started',
                                  title='Check the original report. No records detected.' if has_report else 'No screening report yet',
                                  action='Check report' if has_report else 'Upload reports',
                                  link=f"analysis/{c['id']}", unassigned=not owner, sort=4))
            elif any(k['decision'] in ('Possible Match','Insufficient Information','Escalated') and k['review_status'] in ('Approved','Not required') for k in ks) and not returned:
                target = next(k for k in ks if k['decision'] in ('Possible Match','Insufficient Information','Escalated') and k['review_status'] in ('Approved','Not required'))
                items.append(dict(base, kind='followup', status='attention', title='Follow up unresolved screening evidence',
                                  action='Continue review', link=f"match/{c['id']}?c={target['id']}", unassigned=not owner, sort=1))
            elif awaiting and not returned and (not reviewer or all(_same(k['analyst'], me) for k in awaiting)):
                items.append(dict(base, kind='waiting', status='in_progress', title='Waiting for supervisor approval',
                                  action='View decision', link=f"match/{c['id']}?c={awaiting[0]['id']}", unassigned=not owner, sort=4))
            elif not awaiting and not returned:
                items.append(dict(base, kind='close', status='in_progress', title='Review checks and prepare the final report',
                                  action='Open case', link=f"case/{c['id']}", unassigned=not owner, sort=5))
            if c.get('review_due') and c['review_due'] <= today and mine:
                items.append(dict(base, kind='periodic', status='risk', title=f"Periodic review overdue since {c['review_due']}",
                                  action='Open case', link=f"case/{c['id']}", sort=2))
        if reviewer and awaiting:
            theirs = [k for k in awaiting if not _same(k['analyst'], me)]
            if theirs:
                reasons = sorted({decrypt_json(k['review_data']).get('review_reason') or 'Decision type' for k in theirs})
                items.append(dict(base, kind='approval', status='attention', title=f'{len(theirs)} decision(s) awaiting your approval',
                                  detail='Reason: ' + ', '.join(reasons), action='Review decisions', link=f"match/{c['id']}?c={theirs[0]['id']}", sort=1))
    if news is not None:
        try:
            crit = news.counts().get('critical_unread', 0)
            if crit:
                items.append(dict(kind='news', status='risk', title=f'{crit} critical update(s) unread — for example a new sanctions listing that may match a customer',
                                  action='Open updates', link='updates', sort=0))
            for scope, label in (('ofac', 'OFAC sanctions news'), ('regulators', 'Regulators news')):
                n = news.counts(scope)
                if n.get('overdue'):
                    items.append(dict(kind='news', status='risk', title=f"{label}: {n['overdue']} overdue item(s)", action='Open', link='updates', sort=2))
                if n.get('mine'):
                    items.append(dict(kind='news', status='attention', title=f"{label}: {n['mine']} assigned to you", action='Open', link='updates', sort=3))
                if n.get('new'):
                    items.append(dict(kind='news', status='not_started', title=f"{label}: {n['new']} new since your last review", action='Open', link='updates', sort=6))
        except Exception:  # noqa: BLE001 — regulatory news is optional for this list
            pass
    if ubo is not None:
        for u in ubo.list():
            if u['status'] != 'Signed off' and (_same(u.get('created_by'), me) or reviewer):
                items.append(dict(kind='ubo', status='in_progress' if u['status'] == 'In review' else 'not_started',
                                  title=f"UBO check {u['ref']} not signed off", name=(u.get('company') or {}).get('name'), is_demo=u['is_demo'],
                                  action='Open', link=f"ubo/{u['id']}", sort=5))
    items.sort(key=lambda x: (x.get('sort', 9), not x.get('overdue'), x.get('target_date') or '9999', x.get('case_ref') or ''))
    counts = {s: sum(1 for i in items if i['status'] == s) for s in ('risk', 'attention', 'in_progress', 'not_started')}
    return dict(me=me, items=items, counts=counts, team=sorted(team.values(), key=lambda t: (t['name'] == '(unassigned)', t['name'].casefold())),
                unassigned=team.get('(unassigned)', {}).get('cases', 0))
