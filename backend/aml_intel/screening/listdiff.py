"""Changes between two downloads of an official sanctions list: additions, removals and amendments.

Each list entry has a stable reference (UN reference number, EU/UK/OFAC unique ID), so the comparison is exact. A change set
is recorded every time a new official download differs from the previous one; the Updates inbox turns each change set into
one update that links to the official list page. The names come from the official public lists themselves.
"""
import json
from datetime import datetime, timezone
from pathlib import Path

MAX_SETS = 60          # change sets kept per list
MAX_ENTRIES = 300      # entries listed per kind in one change set (counts are always complete)
FIELDS = ('name', 'kind', 'aliases', 'programs', 'remarks', 'attrs')


def _norm(e):
    return dict(name=e.name, kind=e.kind, aliases=sorted(e.aliases or []), programs=sorted(e.programs or []),
                remarks=e.remarks or '', attrs={k: sorted(v) if isinstance(v, (list, tuple)) else v for k, v in (e.identity or {}).items()})


def diff(old_entries, new_entries):
    old = {e.uid: _norm(e) for e in old_entries if e.uid}
    new = {e.uid: _norm(e) for e in new_entries if e.uid}
    added = [dict(uid=u, name=v['name'], kind=v['kind'], programs=v['programs']) for u, v in new.items() if u not in old]
    removed = [dict(uid=u, name=v['name'], kind=v['kind'], programs=v['programs']) for u, v in old.items() if u not in new]
    amended = []
    for u, v in new.items():
        if u in old and old[u] != v:
            changed = [f for f in FIELDS if old[u][f] != v[f]]
            amended.append(dict(uid=u, name=v['name'], kind=v['kind'], programs=v['programs'], changed=changed))
    return dict(added=added, removed=removed, amended=amended)


def _path(data_dir, key):
    return Path(data_dir) / 'lists' / f'{key}.changes.json'


def history(data_dir, key):
    p = _path(data_dir, key)
    try:
        return json.loads(p.read_text(encoding='utf-8')) if p.exists() else dict(baseline=None, sets=[])
    except (OSError, ValueError):
        return dict(baseline=None, sets=[])


def record(data_dir, key, old_meta, new_meta, old_entries, new_entries):
    """Compare two downloads and store the change set. The first download only becomes the baseline."""
    h = history(data_dir, key)
    if old_entries is None:
        h['baseline'] = dict(published=new_meta.get('published'), retrieved_at=new_meta.get('retrieved_at'), count=new_meta.get('count'),
                             sha256=new_meta.get('sha256'))
    else:
        d = diff(old_entries, new_entries)
        if d['added'] or d['removed'] or d['amended']:
            h['sets'].append(dict(
                id=new_meta['sha256'][:16], previous_published=old_meta.get('published') if old_meta else None,
                published=new_meta.get('published'), retrieved_at=new_meta.get('retrieved_at') or datetime.now(timezone.utc).isoformat(timespec='seconds'),
                source=new_meta.get('source'), counts={k: len(v) for k, v in d.items()},
                **{k: v[:MAX_ENTRIES] for k, v in d.items()}))
            h['sets'] = h['sets'][-MAX_SETS:]
        if not h.get('baseline'):
            h['baseline'] = dict(published=old_meta.get('published') if old_meta else None, retrieved_at=old_meta.get('retrieved_at') if old_meta else None,
                                 count=len(old_entries), sha256=old_meta.get('sha256') if old_meta else None)
    p = _path(data_dir, key)
    tmp = p.with_suffix('.tmp')
    tmp.write_text(json.dumps(h, ensure_ascii=False), encoding='utf-8')
    tmp.replace(p)
    return h
