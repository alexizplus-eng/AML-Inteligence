"""Labelled synthetic benchmark for screening-report extraction and identity comparison.

Generates randomised fictional reports in five layouts with known ground truth, runs the real pipeline
(PDF -> isolated extraction -> parser -> identity engine) and reports candidate recall/precision and field
accuracy. These are SYNTHETIC layouts written for this project — results say nothing about accuracy on
real LexisNexis/WorldCompliance exports, which must be measured with labelled real (approved) reports.

Usage:  python tools/benchmark.py [--reports 40] [--seed 7]
"""
import argparse
import json
import random
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'backend'))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tests'))

FIRST = ['Anna', 'Marco', 'Elena', 'Yusuf', 'Ivan', 'Sofia', 'Daniel', 'Leila', 'Petros', 'Hannah', 'Omar', 'Nadia', 'Lukas', 'Chloe']
LAST = ['Demopoulou', 'Testerman', 'Examplova', 'Fictionson', 'Placeholder', 'Samplewood', 'Mockridge', 'Dummett', 'Synthetica']
NATS = ['British', 'Cypriot', 'Greek', 'German', 'Russian', 'French', 'Lebanese', 'Italian']
LAYOUTS = ['labelled', 'numbered', 'record_of', 'inline', 'continuation']


def person(rng):
    y, m, d = rng.randint(1940, 2000), rng.randint(1, 12), rng.randint(1, 28)
    return dict(name=f'{rng.choice(FIRST)} {rng.choice(LAST)}', dob=f'{y}-{m:02d}-{d:02d}', nationality=rng.choice(NATS),
                ref=f'X-{rng.randint(1000, 9999)}', score=str(rng.randint(60, 100)), listed=f'20{rng.randint(10, 24)}-0{rng.randint(1, 9)}-1{rng.randint(0, 9)}')


def render(layout, people, rng):
    lines = [f'Screening results ({len(people)} matches found)']
    for i, p in enumerate(people, 1):
        if layout == 'labelled':
            lines += [f'Match {i}: {p["name"]}', f'Date of birth: {p["dob"]}', f'Nationality: {p["nationality"]}', f'Reference ID: {p["ref"]}', f'Date listed: {p["listed"]}']
        elif layout == 'numbered':
            lines += [f'{i}. {p["name"]} Score: {p["score"]}', f'DOB: {p["dob"]}', f'Citizenship: {p["nationality"]}', f'Record ID: {p["ref"]}', f'Last updated: {p["listed"]}']
        elif layout == 'record_of':
            lines += [f'Record {i} of {len(people)}', f'Name: {p["name"]}', f'Date of birth: {p["dob"]}', f'Nationality: {p["nationality"]}', f'Reference ID: {p["ref"]}']
        elif layout == 'inline':
            lines += [f'Candidate: {p["name"]}', f'Date of birth: {p["dob"]}   Nationality: {p["nationality"]}   Reference ID: {p["ref"]}', f'Source date: {p["listed"]}']
        else:  # continuation: profile notes push fields onto the next page
            lines += [f'Match {i}: {p["name"]}', 'Profile notes: ' + 'Fictional narrative text. ' * 3] + ['Additional fictional profile text line.'] * rng.randint(8, 30) + \
                     [f'Date of birth: {p["dob"]}', f'Nationality: {p["nationality"]}', f'Reference ID: {p["ref"]}']
        lines.append('')
    pages, cur = [], []
    for l in lines:
        cur.append(l)
        if len(cur) >= 45:
            pages.append(cur)
            cur = []
    if cur:
        pages.append(cur)
    return pages


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--reports', type=int, default=40)
    ap.add_argument('--seed', type=int, default=7)
    args = ap.parse_args()
    rng = random.Random(args.seed)
    from helpers import make_pdf
    from aml_intel.ingestion import parser, reader
    from aml_intel.identity import engine
    stats = {l: dict(reports=0, truth=0, found=0, matched=0, fields=0, fields_ok=0, dob_leaks=0, count_ok=0) for l in LAYOUTS}
    t0 = time.time()
    for n in range(args.reports):
        layout = LAYOUTS[n % len(LAYOUTS)]
        people = [person(rng) for _ in range(rng.randint(1, 8))]
        res = parser.parse(reader.extract_pages(make_pdf(render(layout, people, rng))))
        s = stats[layout]
        s['reports'] += 1
        s['truth'] += len(people)
        s['found'] += len(res['candidates'])
        s['count_ok'] += int(not any('were extracted' in w for w in res['warnings']))
        for p, c in zip(people, res['candidates']):
            if c['name'] != p['name']:
                continue
            s['matched'] += 1
            a = c['attributes']
            for key, val in (('dob', p['dob']), ('nationality', p['nationality']), ('reference_id', p['ref'])):
                s['fields'] += 1
                s['fields_ok'] += int([x['value'] for x in a.get(key, [])] == [val])
            s['dob_leaks'] += int(any(x['value'] == p['listed'] for x in a.get('dob', [])))
            prof = dict(subject_type='individual', full_name=p['name'], dob=p['dob'], nationalities=p['nationality'])
            assert engine.assess(prof, c)['preliminary']['key'] in ('strong', 'possible')
    tot = {k: sum(s[k] for s in stats.values()) for k in next(iter(stats.values()))}
    out = dict(note='Synthetic layouts only — not evidence of accuracy on real provider reports.', seed=args.seed, seconds=round(time.time() - t0, 1),
               by_layout={l: dict(reports=s['reports'], candidate_recall=round(s['matched'] / s['truth'], 3), extracted=s['found'], truth=s['truth'],
                                  field_accuracy=round(s['fields_ok'] / max(1, s['fields']), 3), source_date_as_dob=s['dob_leaks'], count_reconciled=f"{s['count_ok']}/{s['reports']}")
                          for l, s in stats.items()},
               overall=dict(candidate_recall=round(tot['matched'] / tot['truth'], 3), candidate_precision=round(tot['matched'] / max(1, tot['found']), 3),
                            field_accuracy=round(tot['fields_ok'] / max(1, tot['fields']), 3), source_date_as_dob=tot['dob_leaks']))
    print(json.dumps(out, indent=2))


if __name__ == '__main__':
    main()
