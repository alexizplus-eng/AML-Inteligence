"""Build a self-contained offline browser screening desk using the project's own readers."""
import argparse
import ast
import base64
import gzip
import hashlib
import html
import io
import json
from pathlib import Path
import zipfile

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
SRC = BASE / 'backend' / 'aml_intel'


def part(path, names, imports):
    """Include pure functions from the backend without desktop, DB or network dependencies."""
    text = (SRC / path).read_text('utf-8')
    selected = {}
    for node in ast.parse(text).body:
        if isinstance(node, ast.FunctionDef):
            selected[node.name] = node
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name):
            selected[node.targets[0].id] = node
    return imports + '\n' + '\n\n'.join(ast.get_source_segment(text, selected[name]) for name in names.split())


def modules():
    import anyascii
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        def add(name, data):
            z.writestr(zipfile.ZipInfo(name, (2026,1,1,0,0,0)),data,compress_type=zipfile.ZIP_DEFLATED)
        for folder in ('','identity/','ingestion/'):
            add('aml_intel/'+folder+'__init__.py','')
        for path in ('triage','review','casesummary','identity/context','identity/engine','identity/countries',
                     'identity/normalize','identity/dates','identity/names','identity/provider_check',
                     'ingestion/providers','ingestion/parser'):
            add('aml_intel/'+path+'.py',(SRC/(path+'.py')).read_text('utf-8'))
        add('aml_intel/rules.py',part('resolution.py','focus annotate _identity _number conflicting_identifiers',
            'import re\nfrom .identity import context\nfrom .triage import _date'))
        add('aml_intel/tables.py',part('ingestion/reader.py','TABLES _find _tables','import re'))
        add('aml_intel/idfields.py',part('identity/document_read.py','FIELDS _LABELS mrz_check passport extract',
                                        'import re\nfrom datetime import date\nfrom .identity import dates'))
        package = Path(anyascii.__file__).parent
        for path in sorted(package.rglob('*')):
            if path.is_file() and '__pycache__' not in path.parts and path.suffix in ('.py','.rz',''):
                add(path.relative_to(package.parent).as_posix(),path.read_bytes())
        add('desk.py',(HERE/'desk.py').read_text('utf-8'))
    return buf.getvalue()


def packed(data):
    return base64.b64encode(gzip.compress(data, compresslevel=5, mtime=0)).decode('ascii')


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--deps',type=Path, default=HERE/'node_modules')
    p.add_argument('--out',type=Path, default=BASE.parent/'AML_Intelligence.html')
    a = p.parse_args()
    dep = a.deps
    files = {'pdf':'@embedpdf/pdfium/dist/index.browser.js','pdfwasm':'@embedpdf/pdfium/dist/pdfium.wasm',
             'py':'pyodide/pyodide.mjs','pyasm':'pyodide/pyodide.asm.mjs','pywasm':'pyodide/pyodide.asm.wasm',
             'stdlib':'pyodide/python_stdlib.zip','lock':'pyodide/pyodide-lock.json',
             'ocr':'tesseract.js/dist/tesseract.min.js','ocrworker':'tesseract.js/dist/worker.min.js',
             'core':'tesseract.js-core/tesseract-core-lstm.wasm.js','eng':'@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'}
    data = {k:(dep/v).read_bytes() for k,v in files.items()}
    # Load the pinned Pyodide WebAssembly module from the document's own blob.
    lookup = b'e+"pyodide.asm.wasm"'
    if data['py'].count(lookup)!=1:
        raise RuntimeError('Check the Pyodide loader before changing versions')
    data['py'] = data['py'].replace(lookup,b'globalThis.localPythonWasm')
    # Tesseract.js 7 loads inline language objects with .code and .data, but
    # passes the full binary as a name during initialization. Use its code.
    selector = b'return"string"==typeof t?t:t.data})).join("+")'
    assert data['ocrworker'].count(selector)==1
    data['ocrworker']=data['ocrworker'].replace(selector,selector.replace(b't.data',b't.code'))
    data['app'] = modules()
    data['worker'] = (HERE/'worker.js').read_bytes()
    for key, name in [('sampleBR','Fictional_Bridger_Report.pdf'),('sampleWC','Fictional_World-Check_Report.pdf'),
                      ('sampleWCO','Fictional_WorldCompliance_Profile.pdf')]:
        data[key] = (BASE/'samples'/name).read_bytes()
    notices = ['Offline browser components. Python application modules are selected from AML Intelligence.',
               'Pyodide 314.0.8 (MPL-2.0) · https://github.com/pyodide/pyodide · bundled loader uses an offline resource URL.',
               'CPython (PSF) · https://docs.python.org/3/license.html',
               'Tesseract English data (Apache-2.0) · https://github.com/tesseract-ocr/tessdata_fast',
               'AnyAscii 0.3.3 (ISC) · https://github.com/anyascii/anyascii']
    from importlib.metadata import distribution
    pkg=distribution('anyascii')
    for f in pkg.files:
        if 'LICENSE' in f.name.upper():
            notices.append(pkg.locate_file(f).read_text('utf-8'))
    for file in ('@embedpdf/pdfium/LICENSE','@embedpdf/pdfium/LICENSE.pdfium','tesseract.js/LICENSE',
                 'tesseract.js-core/LICENSE','tesseract.js/dist/worker.min.js.LICENSE.txt','tesseract.js/dist/tesseract.min.js.LICENSE.txt'):
        if (dep/file).exists():
            notices.extend([file,(dep/file).read_text('utf-8')])
    script=(HERE/'main.js').read_text('utf-8')
    digest=base64.b64encode(hashlib.sha256(script.encode('utf-8')).digest()).decode('ascii')
    template=(HERE/'index.html').read_text('utf-8')
    output=(template.replace('%%CSS%%',(HERE/'style.css').read_text('utf-8')).replace('%%HASH%%',digest)
            .replace('%%NOTICES%%',html.escape('\n\n'.join(notices))).replace('%%SCRIPT%%',script)
            .replace('%%DATA%%',json.dumps({k:packed(v) for k,v in data.items()},separators=(',',':'))))
    a.out.write_bytes(output.encode('utf-8'))
    print(a.out, a.out.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
