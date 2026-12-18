"""Release gate: everything that must be true before a version leaves the developer's machine.

    python tools/release_check.py            all checks, including the full test suite
    python tools/release_check.py --quick    everything except the tests and the frontend build

Exit code 0 only if every check passes. The same script runs in the CI pipeline (.github/workflows/ci.yml).
"""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))
sys.path.insert(0, str(ROOT / 'tools'))
RESULTS = []


def check(name):
    def wrap(fn):
        try:
            msg = fn()
            RESULTS.append((True, name, msg or ''))
        except AssertionError as e:
            RESULTS.append((False, name, str(e)))
        return fn
    return wrap


def run_all(quick):
    from aml_intel import config
    from aml_intel.storage import db

    @check('Version number is the same everywhere')
    def _():
        v = config.VERSION
        readme = (ROOT / 'README.md').read_text(encoding='utf-8').splitlines()[0]
        notes = (ROOT / 'RELEASE_NOTES.md').read_text(encoding='utf-8')
        first = re.search(r'^## (\S+)', notes, re.M)
        assert v in readme, f'README title does not mention {v}: {readme!r}'
        assert first and first.group(1) == v, f'RELEASE_NOTES.md must start with "## {v}", found {first.group(0) if first else None!r}'
        return v

    @check('No real customer data in the project')
    def _():
        import privacy_scan
        hits = [str(f.relative_to(ROOT)) for f in privacy_scan.files([ROOT]) if privacy_scan.scan_bytes(f.read_bytes())]
        assert not hits, 'found in: ' + ', '.join(hits)

    @check('No placeholder code left in the application')
    def _():
        bad = []
        for f in list((ROOT / 'backend' / 'aml_intel').rglob('*.py')) + list((ROOT / 'frontend' / 'src').rglob('*.tsx')) + list((ROOT / 'frontend' / 'src').rglob('*.ts')):
            for n, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
                if re.search(r'\b(TODO|FIXME|XXX)\b|rest stays the same', line):
                    bad.append(f'{f.relative_to(ROOT)}:{n}')
        assert not bad, ', '.join(bad[:10])

    @check('Database migrations are complete and in order')
    def _():
        missing = [v for v in range(1, db.SCHEMA_VERSION + 1) if v not in db.MIGRATIONS]
        assert not missing, f'no migration for version(s) {missing}'
        assert max(db.MIGRATIONS) == db.SCHEMA_VERSION, f'highest migration {max(db.MIGRATIONS)} ≠ SCHEMA_VERSION {db.SCHEMA_VERSION}'
        return f'schema {db.SCHEMA_VERSION}'

    @check('Built interface matches index.html')
    def _():
        web = ROOT / 'backend' / 'aml_intel' / 'web'
        html = (web / 'index.html').read_text(encoding='utf-8')
        named = set(re.findall(r'assets/([\w.-]+)', html))
        present = {p.name for p in (web / 'assets').glob('*')}
        assert named and named <= present, f'index.html names missing files: {sorted(named - present)}'
        extra = sorted(p for p in present - named if p.startswith('index-'))
        assert not extra, f'old interface files left in web/assets: {extra}'

    @check('Dependencies are locked')
    def _():
        lock = (ROOT / 'requirements.lock').read_text(encoding='utf-8')
        pins = dict(re.findall(r'^([A-Za-z0-9_.-]+)==([^\s;]+)', lock, re.M))
        wanted = [re.split(r'[<>=;\s\[]', l.strip())[0].lower() for l in (ROOT / 'requirements.txt').read_text(encoding='utf-8').splitlines()
                  if l.strip() and not l.lstrip().startswith(('#', '-'))]
        missing = [w for w in wanted if w not in {k.lower() for k in pins}]
        assert not missing, f'not in requirements.lock: {missing} — run: uv pip compile requirements.txt --universal --python-version 3.12 -o requirements.lock'
        return f'{len(pins)} packages pinned'

    if not quick:
        @check('Frontend type-check and build')
        def _():
            shell = sys.platform == 'win32'
            for cmd in (['npx', 'tsc', '-b'], ['npx', 'vite', 'build']):
                r = subprocess.run(cmd, cwd=ROOT / 'frontend', capture_output=True, text=True, shell=shell)
                assert r.returncode == 0, ' '.join(cmd) + ' failed:\n' + (r.stdout + r.stderr)[-1500:]

        @check('Full test suite')
        def _():
            r = subprocess.run([sys.executable, '-m', 'pytest', '-q', '-p', 'no:cacheprovider'], cwd=ROOT, capture_output=True, text=True)
            tail = [l for l in (r.stdout + r.stderr).splitlines() if re.search(r'passed|failed|error', l)][-1:]
            assert r.returncode == 0, 'tests failed: ' + ' '.join(tail) + '\n' + r.stdout[-2000:]
            return ' '.join(tail)


def main():
    quick = '--quick' in sys.argv
    run_all(quick)
    for ok, name, msg in RESULTS:
        print(('PASS ' if ok else 'FAIL ') + name + (f' — {msg}' if msg else ''))
    failed = [r for r in RESULTS if not r[0]]
    print(f'\n{len(RESULTS) - len(failed)}/{len(RESULTS)} checks passed' + (' — DO NOT RELEASE' if failed else ' — ready to release'))
    if '--json' in sys.argv:
        print(json.dumps([dict(ok=o, check=n, detail=m) for o, n, m in RESULTS]))
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
