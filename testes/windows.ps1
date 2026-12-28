# Instala, usa pelo atalho, reabre, atualiza por cima e desinstala. So para maquina de teste: mexe no app instalado.
param([Parameter(Mandatory)][string]$Instalador, [string]$Fotos = "fotos")
$ErrorActionPreference = "Stop"
$pasta = "$env:LOCALAPPDATA\AppEstudos"; $dados = "$env:APPDATA\AppEstudos"; $atalho = [Environment]::GetFolderPath("Desktop") + "\App de estudos.lnk"; $node = "$pasta\node\node.exe"
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path; New-Item -ItemType Directory -Force $Fotos | Out-Null; $Fotos = (Resolve-Path $Fotos).Path
function Certo($ok, $texto) { if (-not $ok) { throw "FALHOU: $texto" }; Write-Host "certo: $texto" }
function NoAr { try { (Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:8095/).StatusCode -eq 200 } catch { $false } }
function Espera($bloco, $s = 30) { for ($i = 0; $i -lt $s * 2; $i++) { if (& $bloco) { return $true }; Start-Sleep -Milliseconds 500 }; return $false }
function Instala { $p = Start-Process $Instalador "/S" -Wait -PassThru; Certo ($p.ExitCode -eq 0) "instalador terminou sem erro" }
function Janela { @(Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*AppEstudosNavegador*" }).Count -gt 0 }
function Foto($nome) { Add-Type -AssemblyName System.Windows.Forms, System.Drawing; $t = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $b = New-Object System.Drawing.Bitmap $t.Width, $t.Height; $g = [System.Drawing.Graphics]::FromImage($b); try { $g.CopyFromScreen(0, 0, 0, 0, $b.Size); $b.Save("$Fotos\$nome.png") } catch { Write-Host "sem foto da area de trabalho" } }
function Usa($passo) { & $node "$aqui\windows.mjs" $passo $Fotos; Certo ($LASTEXITCODE -eq 0) "uso do app: $passo" }
Instala
Certo (Test-Path $node) "programa no lugar"; Certo (Test-Path $atalho) "atalho na area de trabalho"
Start-Process $atalho
Certo (Espera { NoAr }) "o app ligou pelo atalho"; Certo (Espera { Janela }) "a janela abriu"; Start-Sleep 6; Foto "area-de-trabalho"
Usa "primeiro"
& "$pasta\windows\parar.ps1" -Pasta $pasta; Certo (-not (NoAr)) "o app desligou"
Start-Process $atalho; Certo (Espera { NoAr }) "o app reabriu"; Usa "reabrir"
Instala; Certo (-not (NoAr)) "atualizar por cima desliga a versao antiga"
Start-Process $atalho; Certo (Espera { NoAr }) "abriu depois de atualizar"; Usa "reabrir"
Start-Process "$pasta\Desinstalar.exe" "/S" -Wait
Certo (Espera { -not (Test-Path $pasta) }) "desinstalar tirou o programa"; Certo (-not (Test-Path $atalho)) "desinstalar tirou o atalho"
Certo (-not (Test-Path "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\AppEstudos")) "saiu da lista de programas"
Certo (@(Get-ChildItem "$dados\perfis\*.json").Count -eq 1) "o perfil da pessoa continua guardado"
Write-Host "Windows: tudo certo"
