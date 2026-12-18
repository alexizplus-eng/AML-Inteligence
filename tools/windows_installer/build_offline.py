"""Build from an existing, trusted release runtime without network access or NSIS.
Run on Windows: python tools/windows_installer/build_offline.py
"""
from hashlib import sha256
from pathlib import Path
import html
import os
import re
import subprocess
import sys
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
OUT = ROOT / 'dist_windows'
sys.path[:0] = [str(ROOT/'backend'),str(ROOT/'tools')]
from aml_intel.config import VERSION
from privacy_scan import scan_bytes
from build_installer import WEB_BAT, NOTICE, desktop_bat

PREFIX = 'AML Intelligence/'
BASE = OUT / 'AML_Intelligence_Portable_2.2.0.zip'
if not BASE.exists():
    BASE = OUT / 'AML_Intelligence_Portable_1.8.1.zip'
PORTABLE = OUT / f'AML_Intelligence_Portable_{VERSION}.zip'
SETUP = OUT / f'AML_Intelligence_Setup_{VERSION}.exe'


def guide():
    sections = []
    for name in ['USER_GUIDE','TEAM_PILOT']:
        raw = (ROOT / 'docs' / (name+'.md')).read_text('utf-8')
        for line in raw.splitlines():
            text = html.escape(line)
            text = re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',text)
            text = re.sub(r'\x60([^\x60]+)\x60',r'<code>\1</code>',text)
            if line.startswith('#'):
                parts = text.split(' ',1)
                level = min(len(parts[0]),4)
                sections.append(f'<h{level}>{parts[-1]}</h{level}>')
            elif line:
                sections.append('<p>'+text+'</p>')
    return ('<!doctype html><html lang="en"><meta charset="utf-8"><title>AML Intelligence '+VERSION+'</title>'
            '<style>body{max-width:780px;margin:40px auto;padding:0 6%;font:16px/1.6 Segoe UI,sans-serif;color:#142339}'
            'h1{border-top:5px solid #006D68;padding-top:22px}h2{margin-top:30px}code{background:#edf1f6;padding:2px 6px}'
            '</style><body>'+''.join(sections)+'</body></html>')


def build():
    compiler = Path(os.environ['WINDIR'])/'Microsoft.NET'/'Framework64'/'v4.0.30319'/'csc.exe'
    with tempfile.TemporaryDirectory(dir=OUT) as folder:
        folder = Path(folder)
        archive = folder / PORTABLE.name
        with ZipFile(BASE) as old, ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=6) as z:
            assert old.testzip() is None
            for key in old.namelist():
                if key.startswith(PREFIX+'runtime/') and not key.endswith('/'):
                    if '..' in key or '\\' in key or ':' in key:
                        raise ValueError('Unsafe runtime file name')
                    z.writestr(key,old.read(key))
            icon = old.read(PREFIX+'app.ico')
            (folder/'app.ico').write_bytes(icon)
            z.writestr(PREFIX+'app.ico',icon)
            z.writestr(PREFIX+'Start AML Intelligence.bat',desktop_bat())
            z.writestr(PREFIX+'Start demo.bat',desktop_bat(demo=True))
            z.writestr(PREFIX+'Start web version.bat', WEB_BAT.replace('\n','\r\n').encode('ascii'))
            z.writestr(PREFIX+'User Guide.html',guide())
            z.writestr(PREFIX+'NOTICE.txt', NOTICE.format(version=VERSION).replace(
                'Uninstalling keeps this data unless you choose to delete it.',
                'To remove, delete the versioned program folder and shortcuts only. Data stays in its own folder.'))
            z.write(ROOT/'AML_Quick_Search.html',PREFIX+'AML_Quick_Search.html')
            for p in (ROOT/'backend').rglob('*'):
                if not p.is_file() or p.suffix not in {'.py','.html','.css','.js','.json'}:
                    continue
                if p.suffix=='.json' and p.name!='registries.json':
                    raise RuntimeError('Unexpected JSON file '+str(p))
                if scan_bytes(p.read_bytes()):
                    raise RuntimeError('Check for customer data in '+str(p))
                z.write(p,PREFIX+'app/'+p.relative_to(ROOT).as_posix())
            for p in [*(ROOT/'docs').glob('*.md'), ROOT/'README.md',ROOT/'RELEASE_NOTES.md',ROOT/'TROUBLESHOOTING.md']:
                z.write(p,PREFIX+'docs/'+p.name)
            for name in ['Fictional_Bridger_Report.pdf','Fictional_World-Check_Report.pdf','Fictional_WorldCompliance_Profile.pdf',
                         'Fictional_Bulk_Test.csv','XM_Fictional_Match_Demo.pdf']:
                z.write(ROOT/'samples'/name,PREFIX+'samples/'+name)
        with ZipFile(archive) as check:
            assert check.testzip() is None
            assert len(check.namelist()) == len(set(check.namelist()))
            assert check.read(PREFIX+'app/backend/aml_intel/config.py') == (ROOT/'backend/aml_intel/config.py').read_bytes()
        source = (HERE/'OfflineSetup.cs').read_text('utf8').replace('__VERSION__',VERSION).replace('__SHA256__',sha256(archive.read_bytes()).hexdigest())
        (folder/'OfflineSetup.cs').write_text(source,encoding='utf-8-sig')
        exe = folder / SETUP.name
        subprocess.run([compiler,'/nologo','/target:winexe','/optimize+','/platform:x64','/win32icon:app.ico','/out:'+exe.name,
                        '/r:System.IO.Compression.dll','/r:System.Windows.Forms.dll','/r:Microsoft.CSharp.dll',
                        '/resource:'+archive.name+',Payload.zip','OfflineSetup.cs'],cwd=folder,check=True)
        print('Checking the embedded archive...', flush=True)
        check = subprocess.run([exe,'--verify'],capture_output=True,timeout=100,creationflags=subprocess.CREATE_NO_WINDOW)
        if check.returncode:
            raise RuntimeError(check.stderr.decode(errors='replace') or f'Payload verification failed ({check.returncode})')
        archive.replace(PORTABLE)
        exe.replace(SETUP)
    print('Payload checked. No installation performed.')
    for file in (PORTABLE, SETUP):
        print(file.name, file.stat().st_size, sha256(file.read_bytes()).hexdigest())


if __name__ == '__main__':
    build()
