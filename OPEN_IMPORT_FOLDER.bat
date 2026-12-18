@echo off
rem Opens the folder where saved regulator pages, PDFs and emails are imported automatically.
set "IMP=%LOCALAPPDATA%\AML_Intelligence\news_import"
if not "%AML_DATA_DIR%"=="" set "IMP=%AML_DATA_DIR%\news_import"
if not exist "%IMP%" (
  echo The import folder is created the first time AML Intelligence starts. Start the application first.
  pause
  exit /b
)
start "" explorer "%IMP%"
