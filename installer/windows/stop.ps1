$Data = Join-Path $env:APPDATA 'PriceChangeExplainerExtended'
$PidFile = Join-Path $Data 'server.pid'
if (Test-Path $PidFile) {
  $ServerId = [int](Get-Content $PidFile -Raw)
  Stop-Process -Id $ServerId -Force -ErrorAction SilentlyContinue
  Remove-Item $PidFile -Force -ErrorAction SilentlyContinue
  Write-Host 'Price Change Explainer Extended has been stopped.'
} else { Write-Host 'No running application process was found.' }
