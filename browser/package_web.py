"""Assemble the server sources only. Never copy a working database or local configuration."""
import argparse
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = ['Dockerfile', 'docker-compose.yml', '.dockerignore', '.env.example', 'deploy/Caddyfile',
          'requirements.txt', 'requirements.lock', 'docs/SECURITY.md', 'docs/USER_GUIDE.md',
          'docs/KNOWN_ISSUES.md', 'backend/web_server.py']
EXT = {'.py', '.json', '.tsx', '.ts', '.js', '.css', '.html'}


def assemble(target):
    files = subprocess.check_output(['git', 'ls-files', '-z', 'backend/aml_intel/', 'frontend/'],
                                    cwd=ROOT).decode().split('\0')
    source = [name for name in files if Path(name).suffix in EXT and name != 'frontend/vendor-2.2.js']
    items = {name: name for name in CONFIG + source}
    items['README.md'] = 'browser/IT.md'
    for name in items.values():
        f = ROOT / name
        if not f.is_file() or f.is_symlink() or not f.resolve().is_relative_to(ROOT):
            raise ValueError(f'Unexpected file {name}')
    target.mkdir(parents=True, exist_ok=False)
    for name, src in items.items():
        dest = target / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / src, dest)
    print(f'{len(items)} files ready in {target}')


if __name__ == '__main__':
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument('target', type=Path)
    assemble(args.parse_args().target.resolve())
