@echo off
REM Builds a self-contained Windows folder: dist\AML_Intelligence\AML_Intelligence.exe
REM Requires the installation (.venv) first. The web interface is pre-built in backend\aml_intel\web.
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" call INSTALL_WINDOWS.bat
".venv\Scripts\python.exe" -m pip install "pyinstaller>=6.6" || (pause & exit /b 1)
".venv\Scripts\python.exe" -m PyInstaller --noconfirm --clean aml_intelligence.spec || (pause & exit /b 1)
echo.
echo Built: dist\AML_Intelligence\AML_Intelligence.exe  (START_AML.bat uses it automatically)
echo Test the build before distributing it. See docs\TECHNICAL.md - "Windows build".
pause
