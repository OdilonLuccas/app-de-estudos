; Instalador do App de estudos. Só para o usuário, sem pedir administrador. Os perfis ficam em %APPDATA%\AppEstudos e nunca são apagados.
Unicode true
SetCompressor /SOLID lzma
Name "App de estudos"
OutFile "${SAIDA}"
InstallDir "$LOCALAPPDATA\AppEstudos"
RequestExecutionLevel user
BrandingText "App de estudos ${VERSAO}"
VIProductVersion "${VERSAO}.0"
VIAddVersionKey /LANG=1046 "ProductName" "App de estudos"
VIAddVersionKey /LANG=1046 "FileDescription" "Instalador do App de estudos"
VIAddVersionKey /LANG=1046 "FileVersion" "${VERSAO}"
VIAddVersionKey /LANG=1046 "LegalCopyright" "Odilon Luccas, licença MIT"
!include "MUI2.nsh"
!define MUI_ICON "${PROG}\windows\icone.ico"
!define MUI_UNICON "${PROG}\windows\icone.ico"
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION Abrir
!define MUI_FINISHPAGE_RUN_TEXT "Abrir o App de estudos"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "PortugueseBR"
!define CHAVE "Software\Microsoft\Windows\CurrentVersion\Uninstall\AppEstudos"
!define PS 'powershell.exe -NoProfile -ExecutionPolicy Bypass -File'
Section
  InitPluginsDir
  File "/oname=$PLUGINSDIR\parar.ps1" "${PROG}\windows\parar.ps1"
  nsExec::Exec '${PS} "$PLUGINSDIR\parar.ps1" -Pasta "$INSTDIR"'
  Pop $0
  RMDir /r "$INSTDIR\web"
  RMDir /r "$INSTDIR\servico"
  SetOutPath "$INSTDIR"
  File /r "${PROG}\*.*"
  CreateShortcut "$DESKTOP\App de estudos.lnk" "$WINDIR\System32\wscript.exe" '"$INSTDIR\windows\abrir.vbs"' "$INSTDIR\windows\icone.ico"
  CreateShortcut "$SMPROGRAMS\App de estudos.lnk" "$WINDIR\System32\wscript.exe" '"$INSTDIR\windows\abrir.vbs"' "$INSTDIR\windows\icone.ico"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  WriteRegStr HKCU "${CHAVE}" "DisplayName" "App de estudos"
  WriteRegStr HKCU "${CHAVE}" "DisplayVersion" "${VERSAO}"
  WriteRegStr HKCU "${CHAVE}" "DisplayIcon" "$INSTDIR\windows\icone.ico"
  WriteRegStr HKCU "${CHAVE}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${CHAVE}" "NoModify" 1
  WriteRegDWORD HKCU "${CHAVE}" "NoRepair" 1
SectionEnd
Section "Uninstall"
  InitPluginsDir
  File "/oname=$PLUGINSDIR\parar.ps1" "${PROG}\windows\parar.ps1"
  nsExec::Exec '${PS} "$PLUGINSDIR\parar.ps1" -Pasta "$INSTDIR"'
  Pop $0
  RMDir /r "$INSTDIR\web"
  RMDir /r "$INSTDIR\servico"
  RMDir /r "$INSTDIR\node"
  RMDir /r "$INSTDIR\windows"
  Delete "$INSTDIR\*.mjs"
  Delete "$INSTDIR\package.json"
  Delete "$INSTDIR\Desinstalar.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\App de estudos.lnk"
  Delete "$SMPROGRAMS\App de estudos.lnk"
  DeleteRegKey HKCU "${CHAVE}"
SectionEnd
Function Abrir
  Exec '"$WINDIR\System32\wscript.exe" "$INSTDIR\windows\abrir.vbs"'
FunctionEnd
