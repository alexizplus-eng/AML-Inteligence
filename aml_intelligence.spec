# PyInstaller build specification (onedir). Run via BUILD_WINDOWS_EXE.bat.
from PyInstaller.utils.hooks import collect_data_files, collect_submodules, collect_dynamic_libs
datas = [('backend/aml_intel/web', 'aml_intel/web')]
datas += collect_data_files('pypdfium2') + collect_data_files('pypdfium2_raw') + collect_data_files('reportlab') + collect_data_files('docx') + collect_data_files('anyascii')
binaries = collect_dynamic_libs('pypdfium2_raw')
hidden = collect_submodules('aml_intel') + collect_submodules('uvicorn') + ['multipart', 'python_multipart']
a = Analysis(['backend/launcher.py'], pathex=['backend'], binaries=binaries, datas=datas, hiddenimports=hidden, excludes=['tkinter', 'pytest', 'playwright'])
pyz = PYZ(a.pure)
exe = EXE(pyz, a.scripts, [], exclude_binaries=True, name='AML_Intelligence', console=False, icon=None)
coll = COLLECT(exe, a.binaries, a.datas, strip=False, upx=False, name='AML_Intelligence')
