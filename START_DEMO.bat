@echo off
setlocal
cd /d "%~dp0"
if not exist ".venv\Scripts\pythonw.exe" (
  call INSTALL_WINDOWS.bat || exit /b 1
)
start "" ".venv\Scripts\pythonw.exe" "%~dp0backend\launcher.py" --demo
