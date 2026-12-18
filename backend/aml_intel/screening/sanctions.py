"""Official sanctions-list screening (OFAC SDN, UN, UK, EU) with a verified local cache.

* Lists are downloaded only from validated official HTTPS destinations (certificate verification is never
  disabled), cached locally with SHA-256, publication date and retrieval time, and refreshed after 24 hours.
* An analyst may import an official XML file manually; its provenance is recorded as "manual import".
* Matching is local. Only the downloaded public list is used — no customer data leaves the computer.
* A source that fails is reported as unavailable. Zero results never mean clearance.
"""
import json
import threading
import time
from datetime import datetime, timezone
from hashlib import sha256
from pathlib import Path

from ..identity import engine, names
from ..identity.normalize import split_aliases
from . import listdiff
from .lists import international, ofac
from .name_index import NameIndex

LISTS = {
    'OFAC': dict(label='OFAC SDN (United States)', page=ofac.SOURCE_URL, minimum=1000,
                 coverage='US Treasury Specially Designated Nationals list only (not the full non-SDN consolidated list).'),
    'OFAC_CONS': dict(label='OFAC Consolidated (non-SDN) lists', page='https://sanctionslist.ofac.treas.gov/Home/static/consolidated.html', minimum=50,
                      coverage='US non-SDN lists: SSI, FSE, NS-MBS, CAPTA, NS-PLC and others (same XML format as SDN).'),
    'UN': dict(label='UN Security Council Consolidated List', page=international.CONFIG['UN'][1], minimum=500,
               coverage='UN Security Council consolidated sanctions list.'),
    'UK': dict(label='UK Sanctions List (FCDO)', page=international.CONFIG['UK'][1], minimum=1000,
               coverage='UK sanctions designations published by the FCDO.'),
    'EU': dict(label='EU Financial Sanctions (FSF)', page=international.CONFIG['EU'][1], minimum=1000,
               coverage='EU consolidated financial sanctions list.'),
}
MAX_AGE_SECONDS = 24 * 3600
_cache = {}
_lock = threading.Lock()
_source_locks = {key: threading.RLock() for key in LISTS}


def _paths(data_dir, key):
    base = Path(data_dir) / 'lists'
    return base / f'{key}.xml', base / f'{key}.json'


def _parse(key, raw):
    if key in ('OFAC', 'OFAC_CONS'):
        if len(raw) > ofac.MAX_BYTES or b'<!DOCTYPE' in raw.upper() or b'<!ENTITY' in raw.upper():
            raise ValueError('Unsafe or oversized XML')
        return ofac.parse_xml(raw)
    return international.parse(raw, key)


def _download(key):
    if key == 'OFAC':
        return ofac.download()
    if key == 'OFAC_CONS':
        return ofac.download(ofac.CONS_URL)
    return international.download(key)


def store(data_dir, key, raw, source, mode, minimum=None):
    with _source_locks[key]:
        return _store(data_dir, key, raw, source, mode, minimum)


def _store(data_dir, key, raw, source, mode, minimum):
    entries, published = _parse(key, raw)
    minimum = LISTS[key]['minimum'] if minimum is None else minimum
    if len(entries) < minimum:
        raise ValueError(f'Unexpectedly small {key} dataset ({len(entries)} records); not used.')
    xml_path, meta_path = _paths(data_dir, key)
    meta = dict(key=key, count=len(entries), published=published, sha256=sha256(raw).hexdigest(), source=source, mode=mode,
                retrieved_at=datetime.now(timezone.utc).isoformat(timespec='seconds'), retrieved_epoch=time.time())
    # Record what changed since the previous download (feeds the Updates inbox). Never blocks storing the new list.
    old_meta = json.loads(meta_path.read_text()) if meta_path.exists() else None
    if not old_meta or old_meta.get('sha256') != meta['sha256']:
        try:
            old_entries = _parse(key, xml_path.read_bytes())[0] if old_meta and xml_path.exists() else None
            listdiff.record(data_dir, key, old_meta, meta, old_entries, entries)
        except Exception:  # noqa: BLE001 — a failed comparison must not stop screening from using the new official list
            pass
    for path, content in ((xml_path, raw), (meta_path, json.dumps(meta, indent=1).encode('utf-8'))):
        temp = path.with_suffix(path.suffix + '.tmp')
        temp.write_bytes(content)
        temp.replace(path)
    cached = (meta['sha256'], entries, NameIndex(entries))
    with _lock:
        _cache[key] = cached
    return meta


def status(data_dir):
    out = {}
    for key, cfg in LISTS.items():
        _, meta_path = _paths(data_dir, key)
        meta = json.loads(meta_path.read_text()) if meta_path.exists() else None
        age = time.time() - meta['retrieved_epoch'] if meta else None
        out[key] = dict(key=key, label=cfg['label'], page=cfg['page'], coverage=cfg['coverage'], cached=bool(meta), meta=meta,
                        age_hours=round(age / 3600, 1) if age is not None else None, stale=not _fresh(meta))
    return out


def _fresh(meta):
    return bool(meta and 0 <= time.time() - meta['retrieved_epoch'] < MAX_AGE_SECONDS)


def completed(source, as_of=None):
    """Only verified, completed runs can serve as monitoring baselines, including legacy history."""
    meta = source.get('list') or {}
    if as_of and 'stale' not in source and 'retrieved_epoch' in meta:
        # Older releases could record an expired offline cache as Completed.
        try:
            checked_at = datetime.fromisoformat(as_of.replace('Z', '+00:00')).timestamp()
            if checked_at - meta['retrieved_epoch'] >= MAX_AGE_SECONDS:
                return False
        except (ValueError, TypeError, OverflowError):
            return False
    return source.get('status') == 'Completed' and not meta.get('refresh_error') and not source.get('stale')


def load(data_dir, key, refresh=False, offline=False):
    """Return (entries, meta, index). Uses cache when fresh; downloads otherwise (unless offline)."""
    # Coalesce simultaneous downloads without blocking work on unrelated sources.
    requested_at = time.time()
    with _source_locks[key]:
        return _load(data_dir, key, refresh, offline, requested_at)


def _load(data_dir, key, refresh, offline, requested_at):
    xml_path, meta_path = _paths(data_dir, key)
    meta = json.loads(meta_path.read_text()) if meta_path.exists() else None
    fresh = _fresh(meta)
    if (not fresh or (refresh and meta['retrieved_epoch'] < requested_at)) and not offline:
        try:
            raw, source = _download(key)
            meta = store(data_dir, key, raw, source, 'Automatic HTTPS download')
        except Exception as e:
            if not meta:
                raise
            meta = dict(meta, refresh_error=str(e)[:300] or type(e).__name__)
    if not meta:
        raise ValueError('List not downloaded yet and offline mode is on.')
    with _lock:
        cached = _cache.get(key)
    if not cached or cached[0] != meta['sha256']:
        raw = xml_path.read_bytes()
        if sha256(raw).hexdigest() != meta['sha256']:
            raise ValueError('Cached list file does not match its recorded SHA-256 — refresh the list.')
        entries, _ = _parse(key, raw)
        cached = (meta['sha256'], entries, NameIndex(entries))
        with _lock:
            _cache[key] = cached
    return cached[1], meta, cached[2]


def entry_to_candidate(key, entry, matched_name):
    ident = entry.identity or {}
    attrs = {'name': [dict(value=entry.name, source=f'{key} record {entry.uid}', evidence=f'{key} primary name')],
             'aliases': [dict(value=a, source=f'{key} record {entry.uid}', evidence=f'{key} alias') for a in entry.aliases],
             'entity_type': [dict(value=entry.kind, source=f'{key} record', evidence='List record type')] if entry.kind else []}
    for src, dst in (('dob', 'dob'), ('nationality', 'nationality'), ('address_country', 'address_country'),
                     ('registration', 'registration_number'), ('lei', 'lei')):
        for v in ident.get(src, ()):
            attrs.setdefault(dst, []).append(dict(value=v, source=f'{key} record {entry.uid}', evidence=f'{key} {src.replace("_", " ")}'))
    if entry.programs:
        attrs['reason_listed'] = [dict(value=p, source=f'{key} record', evidence='Sanctions programme / regime') for p in entry.programs if p]
    if entry.remarks:
        attrs['notes'] = [dict(value=entry.remarks[:2000], source=f'{key} record', evidence='List remarks')]
    return dict(name=entry.name, attributes=attrs, matched_name=matched_name)


def screen(data_dir, profile, sources=None, threshold=0.85, refresh=False, offline=False, progress=None, cancel=None,
           simulated_list=None, snapshots=None):
    if not 0 < threshold <= 1:
        raise ValueError('Name similarity threshold must be greater than zero and at most one.')
    corporate = profile.get('subject_type') == 'corporate'
    query_names = [x for x in [profile.get('full_name'), profile.get('maiden_name'), *split_aliases(profile.get('aliases'))] if x]
    # Each batch shares exactly the same list versions, including failures.
    if snapshots is None:
        snapshots = {}
    results, statuses = [], {}
    sources = sources or list(LISTS)
    for i, key in enumerate(sources):
        if cancel and cancel.is_set():
            statuses[key] = dict(status='Cancelled', message='Cancelled before this source was checked.')
            continue
        t0 = time.time()
        progress and progress(key, 'Running', int(100 * i / len(sources)))
        try:
            if key == 'DEMO':
                entries = simulated_list or []
                meta = dict(count=len(entries), sha256='simulated', published='n/a', retrieved_at='n/a', mode='SIMULATED — fictional demonstration list')
                idx = NameIndex(entries)
            else:
                if key not in snapshots:
                    snapshots[key] = load(data_dir, key, refresh=refresh, offline=offline)
                if isinstance(snapshots[key], str):
                    raise ValueError(snapshots[key])
                entries, meta, idx = snapshots[key]
        except Exception as e:
            snapshots[key] = str(e)[:300] or type(e).__name__
            statuses[key] = dict(status='Unavailable', message=snapshots[key], elapsed=round(time.time() - t0, 1))
            progress and progress(key, 'Unavailable', None)
            continue
        hits = 0
        for ei in idx.candidates(query_names, corporate, threshold):
            e = entries[ei]
            r = names.compare_names(query_names, [e.name, *e.aliases], threshold=threshold,
                                    corporate=corporate or e.kind.lower() not in ('individual', 'person'))
            if r['score'] >= threshold and r['key'] in ('exact', 'partial', 'variation', 'verify'):
                cand = entry_to_candidate(key, e, r['candidate_value'])
                a = engine.assess(profile, cand)
                results.append(dict(source=key, source_label=LISTS[key]['label'] if key in LISTS else 'SIMULATED demonstration list (fictional)', simulated=key == 'DEMO', uid=e.uid, name=e.name, kind=e.kind, matched_name=r['candidate_value'],
                                    name_similarity=r['score'], name_note=r['note'], programs=list(e.programs), assessment=a,
                                    attributes=cand['attributes'], list_page=LISTS.get(key, {}).get('page', 'https://example.com/fictional-list'),
                                    search_url=ofac.SEARCH_URL if key in ('OFAC', 'OFAC_CONS') else LISTS.get(key, {}).get('page', 'https://example.com/fictional-list')))
                hits += 1
        stale = key != 'DEMO' and not _fresh(meta)
        status_text = 'Completed (SIMULATED list)' if key == 'DEMO' else 'Completed'
        message = f'{meta["count"]} records checked locally.'
        if stale or meta.get('refresh_error'):
            status_text = 'Incomplete (stale list)' if stale else 'Incomplete (refresh failed)'
            message = f'Cached results only. List retrieved {meta["retrieved_at"]}. Refresh before relying on coverage.'
            if meta.get('refresh_error'):
                message += ' Refresh failed: ' + meta['refresh_error']
        statuses[key] = dict(status=status_text, hits=hits, elapsed=round(time.time() - t0, 1), list=meta,
                             message=message, stale=stale)
        progress and progress(key, status_text, None)
    checked = [k for k, v in statuses.items() if completed(v) and k != 'DEMO']
    incomplete = [k for k in sources if k not in checked and k != 'DEMO']
    results.sort(key=lambda r: (-r['name_similarity'], r['source'], r['uid']))
    summary = (f'{len(results)} potential name match(es) at threshold {threshold:.2f}. {len(checked)}/{len([x for x in sources if x != "DEMO"])} official list(s) completed.'
               + (' Includes a SIMULATED fictional demonstration list.' if 'DEMO' in sources else '')
               + (f' INCOMPLETE coverage: {", ".join(incomplete)}. See source status before using results.' if incomplete else '')
               + ' Name screening only; zero results do not mean the customer is cleared.')
    return dict(results=results, sources=statuses, summary=summary, complete=not incomplete, threshold=threshold, names_screened=len(query_names))
