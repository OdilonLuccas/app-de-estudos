' Abre o App de estudos no Windows: liga o programa, se ainda nao estiver ligado, e abre a janela.
Option Explicit
Dim sh, fso, raiz, log, i
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
raiz = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
log = sh.ExpandEnvironmentStrings("%TEMP%") & "\app-estudos.log"
Function NoAr()
  Dim h
  NoAr = False
  On Error Resume Next
  Set h = CreateObject("WinHttp.WinHttpRequest.5.1")
  h.SetTimeouts 1000, 1000, 2000, 2000
  h.Open "GET", "http://127.0.0.1:8095/", False
  h.Send
  If Err.Number <> 0 Then Exit Function
  NoAr = (h.Status = 200) And (InStr(h.ResponseText, "App de estudos") > 0)
End Function
If Not NoAr() Then
  sh.CurrentDirectory = raiz
  sh.Run "cmd /c """"" & raiz & "\node\node.exe"" servidor.mjs > """ & log & """ 2>&1""", 0, False
  For i = 1 To 40
    WScript.Sleep 500
    If NoAr() Then Exit For
  Next
  If Not NoAr() Then
    MsgBox "O App de estudos nao ligou. Veja o motivo em " & log, 48, "App de estudos"
    WScript.Quit 1
  End If
End If
sh.Run "msedge --app=http://estudos.localhost:8095/ --user-data-dir=""" & sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\AppEstudosNavegador"" --no-first-run --no-default-browser-check", 1, False
