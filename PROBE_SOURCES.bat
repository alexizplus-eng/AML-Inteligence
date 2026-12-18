@echo off
cd /d "%~dp0"
echo Checking the official regulator websites (public pages only, obeying robots.txt). This takes about 3 minutes...
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" tools\probe_sources.py
) else (
  python tools\probe_sources.py
)
echo.
echo Finished. You can close this window and tell Claude it is done.
pause
