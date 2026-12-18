@echo off
setlocal
title AML Intelligence - installation
cd /d "%~dp0"
echo.
echo  AML Intelligence 2.5.1 - one-time installation
echo  ---------------------------------------------
where py >nul 2>nul && (set "PY=py -3") || (set "PY=python")
%PY% -c "import sys; assert sys.version_info >= (3, 10), 'Python 3.10+ required'" 2>nul
if errorlevel 1 (
  echo  Python 3.10 or newer was not found.
  echo  Install Python from https://www.python.org/downloads/windows/ ^(tick "Add python.exe to PATH"^) and run this file again.
  pause & exit /b 1
)
if not exist ".venv\Scripts\python.exe" (
  echo  Creating a private Python environment in .venv ...
  %PY% -m venv .venv || (echo  Could not create the environment. & pause & exit /b 1)
)
echo  Installing components (this can take a few minutes) ...
".venv\Scripts\python.exe" -m pip install --upgrade pip >nul
".venv\Scripts\python.exe" -m pip install -r requirements.lock
if errorlevel 1 (
  echo.
  echo  Installation failed. See TROUBLESHOOTING.md ^(proxy / certificate / Python version^).
  echo  Never disable certificate verification to work around network errors.
  pause & exit /b 1
)
echo.
echo  Optional: local OCR for scanned reports requires Tesseract OCR
echo  ^(https://github.com/UB-Mannheim/tesseract/wiki^). The app works without it.
echo.
echo  Creating a desktop shortcut "AML Intelligence" ...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Desktop')+'\AML Intelligence.lnk'); $s.TargetPath='%~dp0START_AML.bat'; $s.WorkingDirectory='%~dp0'; $s.WindowStyle=7; $s.Description='AML Intelligence'; $s.Save()" >nul 2>nul
echo.
echo  Installation complete. Open AML Intelligence from the desktop shortcut or START_AML.bat.
pause
