# Justice Stone editor - desktop app shell (Windows).
# 1) start editor/server.mjs in the background if it is not running
# 2) open it in its own Edge/Chrome app window (no tabs, no address bar)
# 3) when that window closes, stop the server this script started
$ErrorActionPreference = "SilentlyContinue"
$root = Split-Path $PSScriptRoot -Parent
$url = "http://127.0.0.1:4321"
function Test-Up { try { (Invoke-WebRequest "$url/api/config" -UseBasicParsing -TimeoutSec 1).StatusCode -eq 200 } catch { $false } }

$server = $null
if (-not (Test-Up)) {
  $log = Join-Path $PSScriptRoot "editor.log"
  $server = Start-Process node -ArgumentList "editor/server.mjs" -WorkingDirectory $root -WindowStyle Hidden `
    -RedirectStandardOutput $log -RedirectStandardError "$log.err" -PassThru
  for ($i = 0; $i -lt 60 -and -not (Test-Up); $i++) { Start-Sleep -Milliseconds 500 }
}

$browser = @(
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $browser) { Start-Process $url; exit }

# A separate browser profile makes this a standalone window with its own taskbar icon.
$prof = Join-Path $env:LOCALAPPDATA "JusticeStoneEditor"
Start-Process $browser -ArgumentList "--app=$url", "--user-data-dir=`"$prof`"", "--window-size=1500,950", "--no-first-run", "--no-default-browser-check" | Out-Null
Start-Sleep 3
while (Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" |
       Where-Object { $_.CommandLine -like "*JusticeStoneEditor*" }) { Start-Sleep 2 }

if ($server) { taskkill /PID $server.Id /T /F | Out-Null }
