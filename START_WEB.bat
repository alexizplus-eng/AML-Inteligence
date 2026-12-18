@echo off
setlocal
title AML Intelligence - web version (keep this window open)
cd /d "%~dp0"
echo.
echo  AML Intelligence - web version on this computer
echo  -----------------------------------------------
echo  Opens in your normal browser at http://localhost:8080
echo  Only this computer can reach it. Close this window to stop it.
echo.
if not exist ".venv\Scripts\python.exe" (
  echo  First start: running the one-time installation ...
  call INSTALL_WINDOWS.bat || exit /b 1
)
".venv\Scripts\python.exe" -m pip install -q -r requirements.txt >nul 2>nul
set "AML_MODE=web"
set "AML_HOST=127.0.0.1"
if "%AML_PORT%"=="" set "AML_PORT=8080"
set "AML_ALLOWED_HOSTS=localhost,127.0.0.1"
cd backend
"..\.venv\Scripts\python.exe" -c "import sys; from aml_intel import config; from aml_intel.services import Services; from aml_intel.webauth import Accounts; sys.exit(0 if Accounts(Services(config.data_dir()).db).count() else 3)"
if errorlevel 3 (
  echo  No user account exists yet. Create the first ADMINISTRATOR account now.
  echo  Choose a username ^(e.g. your first name^) and a password of at least 12 characters.
  echo  ^(The password is not shown while you type.^)
  echo.
  "..\.venv\Scripts\python.exe" -m aml_intel.admin create-user --role Admin
  if errorlevel 1 ( echo. & echo  The account was not created. Run START_WEB.bat again. & pause & exit /b 1 )
  echo.
)
echo  Starting ... your browser opens in a few seconds.
start "" /b cmd /c "timeout /t 4 /nobreak >nul & start "" http://localhost:%AML_PORT%/"
"..\.venv\Scripts\python.exe" web_server.py
echo.
echo  AML Intelligence (web version) has stopped.
pause
