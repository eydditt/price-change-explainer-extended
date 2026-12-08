$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Runtime = Join-Path $Root 'runtime\node.exe'
$Data = Join-Path $env:APPDATA 'PriceChangeExplainerExtended'
New-Item -ItemType Directory -Force -Path $Data | Out-Null
$env:NODE_ENV = 'production'
$env:HOST = '127.0.0.1'
$env:APP_DB_PATH = Join-Path $Data 'app.sqlite'
$env:APP_SETTINGS_PATH = Join-Path $Data 'settings.json'
$env:APP_TIME_ZONE = 'Asia/Kuala_Lumpur'
$env:APP_COOKIE_SECURE = 'false'
$env:PORT = '3000'

function Test-Port([int]$Port) {
  $client = [System.Net.Sockets.TcpClient]::new()
  try { $client.Connect('127.0.0.1',$Port); return $true }
  catch { return $false }
  finally { $client.Dispose() }
}
$port = 3000
while (Test-Port $port) { $port++ }
$env:PORT = [string]$port
$PidFile = Join-Path $Data 'server.pid'
$Server = Start-Process -FilePath $Runtime -ArgumentList '.output/server/index.mjs' -WorkingDirectory $Root -PassThru -NoNewWindow
Set-Content -Path $PidFile -Value $Server.Id -Encoding ascii
try {
  $ready = $false
  for ($i=0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 500
    try { $health = Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/health" -TimeoutSec 2; if ($health.status -eq 'ok') { $ready=$true; break } } catch {}
    if ($Server.HasExited) { throw 'The application process stopped during startup.' }
  }
  if (-not $ready) { throw 'The application did not become healthy within 20 seconds.' }
  Start-Process "http://127.0.0.1:$port"
  Write-Host ''
  Write-Host 'Price Change Explainer Extended is running.' -ForegroundColor Green
  Write-Host "Browser: http://127.0.0.1:$port"
  Write-Host 'Keep this launcher window open. Press Ctrl+C or close this window to stop the local server.'
  Wait-Process -Id $Server.Id
}
finally {
  if (-not $Server.HasExited) { Stop-Process -Id $Server.Id -Force -ErrorAction SilentlyContinue }
  Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
}
