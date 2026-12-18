@echo off
cd /d "%~dp0"
if exist "dist\AML_Intelligence\AML_Intelligence.exe" (
  start "" "dist\AML_Intelligence\AML_Intelligence.exe"
  exit /b 0
)
if not exist ".venv\Scripts\pythonw.exe" (
  echo First start: running the one-time installation ...
  call INSTALL_WINDOWS.bat || exit /b 1
)
REM Starts without a console window. Errors are shown in a message box and logged to
REM %LOCALAPPDATA%\AML_Intelligence\logs\app.log
start "" ".venv\Scripts\pythonw.exe" "%~dp0backend\launcher.py"
