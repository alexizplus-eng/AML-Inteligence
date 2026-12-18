@echo off
REM FATF Monitoring - daily check without opening the application.
REM   Run now:            double-click this file.
REM   Run every day:      CHECK_FATF_DAILY.bat /install   (creates a Windows scheduled task at 07:40 for your user)
REM   Stop the daily run: CHECK_FATF_DAILY.bat /uninstall
REM Reads only the official FATF website (robots.txt obeyed). The summary is saved in
REM   %LOCALAPPDATA%\AML_Intelligence\exports\fatf\FATF_summary_YYYY-MM-DD.txt
setlocal
cd /d "%~dp0"
set "TASK=AML Intelligence - FATF daily check"
if /i "%~1"=="/install" (
  schtasks /Create /TN "%TASK%" /TR "\"%~f0\" /quiet" /SC DAILY /ST 07:40 /F
  if errorlevel 1 (echo Could not create the scheduled task. & pause & exit /b 1)
  echo Scheduled: every day at 07:40 while you are signed in to Windows. The computer must be on and online.
  pause & exit /b 0
)
if /i "%~1"=="/uninstall" (
  schtasks /Delete /TN "%TASK%" /F
  pause & exit /b 0
)
if not exist ".venv\Scripts\python.exe" (
  echo The application is not installed yet. Run INSTALL_WINDOWS.bat first.
  if /i not "%~1"=="/quiet" pause
  exit /b 1
)
set "PYTHONPATH=%~dp0backend"
".venv\Scripts\python.exe" -m aml_intel.fatf_cli check
set "RC=%ERRORLEVEL%"
if /i not "%~1"=="/quiet" pause
exit /b %RC%
