@echo off
setlocal
title AML Intelligence - put the project under version control (Git)
cd /d "%~dp0"
echo.
echo  This puts the AML Intelligence folder under version control with Git, so every change
echo  has a history and can be undone. Nothing is uploaded anywhere.
echo.
where git >nul 2>nul
if errorlevel 1 (
  echo  Git is not installed. Install it from https://git-scm.com/download/win
  echo  ^(choose the default options^), then run this file again.
  pause
  exit /b 1
)
if exist ".git" (
  echo  Version control is already set up. Recording the current state as a new version...
) else (
  git init -b main >nul
  echo  Version control created.
)
if not exist ".github\workflows\ci.yml" if exist "tools\ci\github-ci.yml" (
  mkdir ".github\workflows" 2>nul
  copy /y "tools\ci\github-ci.yml" ".github\workflows\ci.yml" >nul
  echo  Automatic checks ^(CI^) added: .github\workflows\ci.yml
)
set "PY=python"
if exist ".venv\Scripts\python.exe" set "PY=.venv\Scripts\python.exe"
"%PY%" tools\privacy_scan.py
if errorlevel 1 (
  echo.
  echo  STOPPED: real customer data was found ^(see the file names above^). Remove it first.
  pause
  exit /b 1
)
git add -A
git -c user.name="%USERNAME%" -c user.email="%USERNAME%@localhost" commit -q -m "AML Intelligence - snapshot %DATE% %TIME%"
if errorlevel 1 ( echo  Nothing new to record. ) else ( echo  Recorded. )
echo.
git log --oneline -5
echo.
echo  To back it up privately on GitHub: create a PRIVATE repository there, then run
echo     git remote add origin https://github.com/YOUR-NAME/aml-intelligence.git
echo     git push -u origin main
echo  The checks in .github\workflows\ci.yml then run automatically on every change.
pause
