"""Build the Windows installer (AML_Intelligence_Setup_<version>.exe) and a portable ZIP — Python included.

Runs on Linux (or WSL). Needs: micromamba (conda-forge), NSIS (makensis), Python 3 with pip, pefile, markdown, pillow.

    python tools/windows_installer/build_installer.py --runtime /opt/winpy --out dist_windows

--runtime: a Windows (win-64) Python 3.12 environment made with
    micromamba create -p /opt/winpy --platform win-64 -c conda-forge --override-channels python=3.12
The application's dependencies are added to it as official Windows wheels from PyPI (requirements.lock: exact tested versions).
Before packaging, every Windows DLL/extension in the bundle is checked: each library it imports must be inside the
bundle or be a standard Windows system library. The build stops if anything is missing.
"""
import argparse
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'backend'))
from aml_intel import config  # noqa: E402

# Libraries every supported Windows (10/11, 64-bit) provides.
SYSTEM_DLLS = {x.lower() for x in '''kernel32 user32 gdi32 advapi32 shell32 ole32 oleaut32 ws2_32 crypt32 bcrypt ntdll secur32 rpcrt4 shlwapi
comctl32 comdlg32 version winmm iphlpapi userenv dbghelp psapi setupapi cfgmgr32 imm32 winspool msimg32 usp10 dwrite d2d1 d3d11 dxgi
uxtheme dwmapi wtsapi32 netapi32 normaliz ncrypt mpr powrprof propsys shcore urlmon wininet winhttp wldap32 bcryptprimitives
msvcrt combase sspicli cryptbase gdiplus windowscodecs credui ktmw32 mswsock dnsapi fwpuclnt nsi cabinet msi d3dcompiler_47'''.split()}
PRUNE_DIRS = ['Lib/test', 'Lib/idlelib', 'Lib/tkinter', 'Lib/turtledemo', 'Lib/lib2to3', 'Lib/ensurepip', 'Lib/venv', 'Library/lib/tcl8.6',
              'Library/lib/tk8.6', 'Library/include', 'include', 'libs', 'Tools', 'conda-meta', 'Scripts', 'share', 'etc',
              'Lib/site-packages/pip', 'Lib/site-packages/setuptools', 'Lib/site-packages/wheel', 'Lib/site-packages/_distutils_hack',
              'Lib/site-packages/pypdfium2_cli']
PRUNE_FILES = ['.mambarc', 'DLLs/_tkinter.pyd', 'DLLs/tcl86t.dll', 'DLLs/tk86t.dll', 'Library/bin/tcl86t.dll', 'Library/bin/tk86t.dll']


def sh(*a, **k):
    print('+', ' '.join(map(str, a)))
    return subprocess.run(a, check=True, **k)


def make_runtime(src, dst):
    shutil.copytree(src, dst, symlinks=False)
    for d in PRUNE_DIRS:
        shutil.rmtree(dst / d, ignore_errors=True)
    for f in PRUNE_FILES:
        (dst / f).unlink(missing_ok=True)
    for p in list(dst.rglob('*')):
        if p.is_file() and (p.suffix in ('.pdb', '.pyc', '.lib', '.a') or p.name == 'distutils-precedence.pth'):
            p.unlink()
        elif p.is_dir() and p.name == '__pycache__':
            shutil.rmtree(p, ignore_errors=True)
    for p in dst.rglob('*'):                      # tests shipped inside libraries
        if p.is_dir() and p.name in ('tests', 'test') and 'site-packages' in p.parts:
            shutil.rmtree(p, ignore_errors=True)
    # Helper DLLs (OpenSSL, SQLite, libffi, …) next to the modules that load them, where Windows always looks.
    for dll in (dst / 'Library' / 'bin').glob('*.dll'):
        for target in (dst / 'DLLs', dst):
            if not (target / dll.name).exists():
                shutil.copy2(dll, target / dll.name)


def check_dlls(runtime):
    """Every imported DLL must be in the bundle or a Windows system library. Returns the number of files checked."""
    import pefile
    available = {p.name.lower() for p in runtime.rglob('*.dll')} | {p.name.lower() for p in runtime.rglob('*.pyd')} | {'python312.dll', 'python3.dll'}
    missing, checked = {}, 0
    for f in list(runtime.rglob('*.pyd')) + list(runtime.rglob('*.dll')) + [runtime / 'python.exe', runtime / 'pythonw.exe']:
        if f.name.lower().startswith('api-ms-'):
            continue
        try:
            pe = pefile.PE(str(f), fast_load=True)
            pe.parse_data_directories(directories=[pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_IMPORT'], pefile.DIRECTORY_ENTRY['IMAGE_DIRECTORY_ENTRY_DELAY_IMPORT']])
        except pefile.PEFormatError:
            continue
        if pe.FILE_HEADER.Machine != 0x8664:
            missing.setdefault(str(f.relative_to(runtime)), []).append('not a 64-bit Windows file')
        checked += 1
        local = {p.name.lower() for p in f.parent.glob('*') if p.suffix.lower() in ('.dll', '.pyd')}
        for entry in list(getattr(pe, 'DIRECTORY_ENTRY_IMPORT', [])) + list(getattr(pe, 'DIRECTORY_ENTRY_DELAY_IMPORT', [])):
            name = entry.dll.decode(errors='replace').lower()
            stem = name[:-4] if name.endswith('.dll') else name
            if name.startswith(('api-ms-win-', 'ext-ms-')) or stem in SYSTEM_DLLS or name in available or name in local:
                continue
            missing.setdefault(str(f.relative_to(runtime)), []).append(name)
    if missing:
        for k, v in sorted(missing.items()):
            print('MISSING', k, '->', ', '.join(v))
        raise SystemExit(f'{len(missing)} file(s) import libraries that are not in the bundle.')
    return checked


def make_icon(path):
    from PIL import Image, ImageDraw, ImageFont
    size = 256
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([8, 8, size - 8, size - 8], radius=52, fill=(217, 22, 36, 255))
    font = None
    for cand in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if Path(cand).exists():
            font = ImageFont.truetype(cand, 170)
            break
    font = font or ImageFont.load_default()
    box = d.textbbox((0, 0), 'A', font=font)
    d.text(((size - (box[2] - box[0])) / 2 - box[0], (size - (box[3] - box[1])) / 2 - box[1]), 'A', font=font, fill='white')
    im.save(path, sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])


def guide_html(md_path, out):
    import markdown
    body = markdown.markdown(md_path.read_text(encoding='utf-8'), extensions=['tables', 'fenced_code'])
    out.write_text(f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>AML Intelligence — User Guide</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<style>body{{font:15px/1.55 "Segoe UI",system-ui,sans-serif;max-width:920px;margin:30px auto;padding:0 20px;color:#172333}}
h1,h2{{color:#b5121f}}code{{background:#f3f5f8;padding:1px 4px;border-radius:4px}}table{{border-collapse:collapse}}td,th{{border:1px solid #dde4ec;padding:4px 8px}}</style>
</head><body>{body}<hr><p style="color:#526174">AML Intelligence {config.VERSION} · made by AML (Alexander W. Boyiadji)</p></body></html>''', encoding='utf-8')


def desktop_bat(demo=False):
    """Resolve the portable root once, even when called by a relative batch path."""
    args = ' --demo' if demo else ''
    script = r"""@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "AML_ROOT=%~dp0"
if not exist "%AML_ROOT%runtime\pythonw.exe" goto incomplete
if not exist "%AML_ROOT%app\backend\launcher.py" goto incomplete
start "" /D "%AML_ROOT%app\backend" "%AML_ROOT%runtime\pythonw.exe" "%AML_ROOT%app\backend\launcher.py"{args}
if errorlevel 1 goto failed
exit /b 0

:incomplete
echo AML Intelligence is missing a program file. Restore the complete portable folder or run Setup.
echo Program folder: "%AML_ROOT%"
pause
exit /b 1

:failed
echo Windows could not start AML Intelligence. Check permissions for the runtime folder.
pause
exit /b 1
"""
    return script.format(args=args).replace('\n', '\r\n').encode('ascii')


WEB_BAT = r'''@echo off
setlocal
title AML Intelligence - web version (keep this window open)
set "APPDIR=%~dp0"
set "PY=%APPDIR%runtime\python.exe"
cd /d "%APPDIR%app\backend"
echo.
echo  AML Intelligence - web version on this computer
echo  -----------------------------------------------
echo  Opens in your browser at http://localhost:8080 . Only this computer can reach it.
echo  Keep this window open while you work; close it to stop the web version.
echo.
set "AML_MODE=web"
set "AML_HOST=127.0.0.1"
if "%AML_PORT%"=="" set "AML_PORT=8080"
set "AML_ALLOWED_HOSTS=localhost,127.0.0.1"
"%PY%" -c "import sys; from aml_intel import config; from aml_intel.services import Services; from aml_intel.webauth import Accounts; sys.exit(0 if Accounts(Services(config.data_dir()).db).count() else 3)"
if errorlevel 3 (
  echo  No user account exists yet. Create the first ADMINISTRATOR account now.
  echo  Choose a username ^(e.g. your first name^) and a password of at least 12 characters.
  echo  ^(The password is not shown while you type.^)
  echo.
  "%PY%" -m aml_intel.admin create-user --role Admin
  if errorlevel 1 ( echo. & echo  The account was not created. Start the web version again. & pause & exit /b 1 )
  echo.
)
echo  Starting ... your browser opens in a few seconds.
start "" /b cmd /c "timeout /t 4 /nobreak >nul & start "" http://localhost:%AML_PORT%/"
"%PY%" web_server.py
echo.
echo  AML Intelligence (web version) has stopped.
pause
'''

NOTICE = '''AML Intelligence {version} — made by AML (Alexander W. Boyiadji)

What this installs
- AML Intelligence (desktop): opens in its own window (Microsoft Edge or Google Chrome app window).
- AML Intelligence web version: the same application in your browser at http://localhost:8080 with sign-in, roles and
  two-factor authentication (start menu shortcut; the first start asks you to create an administrator account).
- AML Quick Search: one HTML file for manual one-click searches; works without the application.
- A private copy of Python 3.12 and the libraries the application needs (no separate installation).

Where your data goes
- Cases, documents, evidence, settings and the audit trail: %LOCALAPPDATA%\\AML_Intelligence (encrypted at rest).
- Uninstalling keeps this data unless you choose to delete it.

Important
- The application supports, and does not replace, the judgement of an authorised analyst. It never reports a person as
  "clear" because nothing was found; a failed or unconfigured source makes the result INCOMPLETE.
- Use fictional data for testing. Real customer data must not be used until organisational approval, security
  assessment, licensing review and data-protection requirements have been completed.
- External searches run only after you confirm exactly what will be sent. Paid services stay off unless you enable them.
- Optional: scanned (image-only) PDFs need Tesseract OCR installed separately; text PDFs do not.
- This installer is not code-signed: Windows SmartScreen may show "Windows protected your PC" — choose
  "More info" -> "Run anyway" if you trust the source.

Third-party software included: Python (PSF licence), FastAPI, Uvicorn, Pydantic, cryptography, Pillow, pypdfium2 (PDFium),
ReportLab, openpyxl, python-docx, defusedxml, anyascii, segno, truststore, OpenSSL, SQLite, libffi, zlib, bzip2, xz, expat
and the Microsoft Visual C++ runtime. Each remains under its own licence.
'''


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--runtime', required=True, type=Path)
    ap.add_argument('--out', default=ROOT / 'dist_windows', type=Path)
    a = ap.parse_args()
    out = a.out.resolve()
    stage = out / 'stage' / 'AML Intelligence'
    shutil.rmtree(out / 'stage', ignore_errors=True)
    stage.mkdir(parents=True)
    make_runtime(a.runtime, stage / 'runtime')
    n = check_dlls(stage / 'runtime')
    print(f'DLL check: {n} Windows files checked, every imported library is present.')
    ign = shutil.ignore_patterns('__pycache__', '*.pyc', '.pytest_cache')
    shutil.copytree(ROOT / 'backend', stage / 'app' / 'backend', ignore=ign)
    assert (stage / 'app' / 'backend' / 'aml_intel' / 'web' / 'index.html').exists(), 'Build the frontend first (npm run build).'
    shutil.copy2(ROOT / 'AML_Quick_Search.html', stage / 'AML_Quick_Search.html')
    (stage / 'docs').mkdir()
    for f in ('README.md', 'RELEASE_NOTES.md', 'TROUBLESHOOTING.md'):
        if (ROOT / f).exists():
            shutil.copy2(ROOT / f, stage / 'docs' / f)
    for f in (ROOT / 'docs').glob('*.md'):
        shutil.copy2(f, stage / 'docs' / f.name)
    guide_html(ROOT / 'docs' / 'USER_GUIDE.md', stage / 'User Guide.html')
    (stage / 'Start web version.bat').write_bytes(WEB_BAT.replace('\n', '\r\n').encode('ascii'))
    (stage / 'NOTICE.txt').write_bytes(NOTICE.format(version=config.VERSION).replace('\n', '\r\n').encode('utf-8'))
    make_icon(stage / 'app.ico')
    # Never ship real data: same fingerprint scan as every delivery (tools/privacy_scan.py; the details themselves are not stored).
    sys.path.insert(0, str(ROOT / 'tools'))
    from privacy_scan import scan_bytes
    hits = [str(p) for p in (stage / 'app').rglob('*') if p.is_file() and scan_bytes(p.read_bytes())]
    if hits:
        raise SystemExit('Real customer data found in the bundle: ' + ', '.join(hits))
    exe = out / f'AML_Intelligence_Setup_{config.VERSION}.exe'
    sh('makensis', '-V2', f'-DVERSION={config.VERSION}', f'-DSTAGE={stage}', f'-DOUTFILE={exe}', str(HERE / 'installer.nsi'))
    portable = out / f'AML_Intelligence_Portable_{config.VERSION}.zip'
    with zipfile.ZipFile(portable, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        (stage / 'Start AML Intelligence.bat').write_bytes(desktop_bat())
        (stage / 'Start demo.bat').write_bytes(desktop_bat(demo=True))
        for p in sorted(stage.rglob('*')):
            if p.is_file():
                z.write(p, Path('AML Intelligence') / p.relative_to(stage))
        (stage / 'Start AML Intelligence.bat').unlink()
        (stage / 'Start demo.bat').unlink()
    for f in (exe, portable):
        print(f'{f.name}: {f.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
