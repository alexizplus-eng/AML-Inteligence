; AML Intelligence — Windows installer (NSIS). Built by tools/windows_installer/build_installer.py.
; Per-user installation: no administrator rights needed, nothing else to install (Python is included).
Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"

!define APP      "AML Intelligence"
!define COMPANY  "AML (Alexander W. Boyiadji)"
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AMLIntelligence"
; VERSION, STAGE and OUTFILE are passed by the build script (/D...)

Name "${APP} ${VERSION}"
OutFile "${OUTFILE}"
InstallDir "$LOCALAPPDATA\Programs\${APP}"
InstallDirRegKey HKCU "Software\AMLIntelligence" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
BrandingText "${APP} ${VERSION} — made by ${COMPANY}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APP}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "CompanyName" "${COMPANY}"
VIAddVersionKey "FileDescription" "${APP} installer"
VIAddVersionKey "LegalCopyright" "${COMPANY}"

!define MUI_ICON "${STAGE}\app.ico"
!define MUI_UNICON "${STAGE}\app.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Install ${APP} ${VERSION}"
!define MUI_WELCOMEPAGE_TEXT "AML investigation platform: screening-report analysis, identity matching, sanctions screening, UBO Check, regulatory inbox and reports.$\r$\n$\r$\nEverything needed is included — no Python or other software to install. It installs for your Windows user only (no administrator rights).$\r$\n$\r$\nYour cases and settings are stored encrypted in %LOCALAPPDATA%\AML_Intelligence and are kept if you uninstall.$\r$\n$\r$\nUse fictional data for testing. Real customer data must not be used until your organisation has approved it."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchApp
!define MUI_FINISHPAGE_RUN_TEXT "Start ${APP} now"
!define MUI_FINISHPAGE_SHOWREADME "$INSTDIR\User Guide.html"
!define MUI_FINISHPAGE_SHOWREADME_TEXT "Open the User Guide"
!define MUI_FINISHPAGE_SHOWREADME_NOTCHECKED

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "${STAGE}\NOTICE.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"

Function LaunchApp
  SetOutPath "$INSTDIR\app\backend"
  Exec '"$INSTDIR\runtime\pythonw.exe" "$INSTDIR\app\backend\launcher.py"'
FunctionEnd

Section "Install"
  SetShellVarContext current
  ; Replace an earlier version cleanly (the data folder is elsewhere and is not touched).
  RMDir /r "$INSTDIR\runtime"
  RMDir /r "$INSTDIR\app"
  SetOutPath "$INSTDIR"
  File /r "${STAGE}\*.*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\AMLIntelligence" "InstallDir" "$INSTDIR"

  ; Start menu
  CreateDirectory "$SMPROGRAMS\${APP}"
  SetOutPath "$INSTDIR\app\backend"
  CreateShortcut "$SMPROGRAMS\${APP}\${APP}.lnk" "$INSTDIR\runtime\pythonw.exe" '"$INSTDIR\app\backend\launcher.py"' "$INSTDIR\app.ico" 0 SW_SHOWNORMAL "" "AML Intelligence (desktop)"
  SetOutPath "$INSTDIR"
  CreateShortcut "$SMPROGRAMS\${APP}\${APP} - web version (browser, sign-in).lnk" "$INSTDIR\Start web version.bat" "" "$INSTDIR\app.ico" 0 SW_SHOWNORMAL "" "Web version on http://localhost:8080"
  CreateShortcut "$SMPROGRAMS\${APP}\AML Quick Search (manual searches).lnk" "$INSTDIR\AML_Quick_Search.html" "" "$INSTDIR\app.ico" 0
  CreateShortcut "$SMPROGRAMS\${APP}\User Guide.lnk" "$INSTDIR\User Guide.html"
  CreateShortcut "$SMPROGRAMS\${APP}\Uninstall ${APP}.lnk" "$INSTDIR\Uninstall.exe"
  ; Desktop
  SetOutPath "$INSTDIR\app\backend"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\runtime\pythonw.exe" '"$INSTDIR\app\backend\launcher.py"' "$INSTDIR\app.ico" 0 SW_SHOWNORMAL "" "AML Intelligence (desktop)"
  CreateShortcut "$DESKTOP\AML Quick Search.lnk" "$INSTDIR\AML_Quick_Search.html" "" "$INSTDIR\app.ico" 0

  ; Apps & features entry
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINSTKEY}" "Publisher" "${COMPANY}"
  WriteRegStr HKCU "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\app.ico"
  WriteRegStr HKCU "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTKEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  Delete "$DESKTOP\${APP}.lnk"
  Delete "$DESKTOP\AML Quick Search.lnk"
  RMDir /r "$SMPROGRAMS\${APP}"
  RMDir /r "$INSTDIR\runtime"
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\docs"
  Delete "$INSTDIR\*.*"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UNINSTKEY}"
  DeleteRegKey HKCU "Software\AMLIntelligence"
  MessageBox MB_YESNO|MB_ICONQUESTION|MB_DEFBUTTON2 "Also delete your AML Intelligence data (cases, evidence, settings, audit trail) in$\r$\n$LOCALAPPDATA\AML_Intelligence ?$\r$\n$\r$\nChoose No to keep it (recommended — make a backup first if unsure)." IDNO keep
    RMDir /r "$LOCALAPPDATA\AML_Intelligence"
  keep:
SectionEnd
