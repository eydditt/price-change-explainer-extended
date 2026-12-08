$ErrorActionPreference = 'Stop'
$ProjectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$Payload = Join-Path $PSScriptRoot 'payload'
$Output = Join-Path $ProjectRoot 'installer\output'
$NodeCommand = Get-Command node -ErrorAction Stop
$NodePath = $NodeCommand.Source
$NodeVersion = (& $NodePath -p 'process.versions.node').Trim()
if ([version]$NodeVersion -lt [version]'22.16.0') { throw "Node.js 22.16+ is required; found $NodeVersion." }
$IsccCandidates = @(
  "$env:ProgramFiles\Inno Setup 6\ISCC.exe",
  "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe"
)
$ISCC = $IsccCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $ISCC) { throw 'Inno Setup 6 was not found. Install Inno Setup 6, then run this script again.' }

Push-Location $ProjectRoot
try {
  Write-Host '[1/4] Building Nuxt production output...' -ForegroundColor Cyan
  npm run build
  if ($LASTEXITCODE -ne 0) { throw 'Nuxt production build failed.' }

  Write-Host '[2/4] Preparing the self-contained Windows payload...' -ForegroundColor Cyan
  if (Test-Path $Payload) { Remove-Item $Payload -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $Payload | Out-Null
  Copy-Item (Join-Path $ProjectRoot '.output') (Join-Path $Payload '.output') -Recurse
  Copy-Item (Join-Path $ProjectRoot 'database') (Join-Path $Payload 'database') -Recurse
  Copy-Item (Join-Path $ProjectRoot 'sample_data') (Join-Path $Payload 'sample_data') -Recurse
  Copy-Item (Join-Path $ProjectRoot 'installer\windows\launch.ps1') $Payload
  Copy-Item (Join-Path $ProjectRoot 'installer\windows\stop.ps1') $Payload
  New-Item -ItemType Directory -Force -Path (Join-Path $Payload 'runtime') | Out-Null
  Copy-Item $NodePath (Join-Path $Payload 'runtime\node.exe')
  $NodeLicense = Join-Path (Split-Path $NodePath -Parent) 'LICENSE'
  if (Test-Path $NodeLicense) { Copy-Item $NodeLicense (Join-Path $Payload 'runtime\NODE-LICENSE.txt') }
  Copy-Item (Join-Path $PSScriptRoot 'THIRD_PARTY_NOTICES.md') $Payload

  Write-Host '[3/4] Running source security preflight and checking payload contents...' -ForegroundColor Cyan
  npm run security:preflight
  if ($LASTEXITCODE -ne 0) { throw 'Source security preflight failed.' }
  if (-not (Test-Path (Join-Path $Payload '.output\server\index.mjs'))) { throw 'Nuxt server output is missing.' }
  if (-not (Test-Path (Join-Path $Payload 'sample_data\normalized.json'))) { throw 'Built-in sample data is missing.' }
  if (Get-ChildItem $Payload -Recurse -Force -File | Where-Object { $_.Name -eq '.env' -or $_.Name -like '*.sqlite' }) { throw 'A local secret or developer database was found in the installer payload.' }

  Write-Host '[4/4] Compiling Windows installer...' -ForegroundColor Cyan
  New-Item -ItemType Directory -Force -Path $Output | Out-Null
  & $ISCC (Join-Path $PSScriptRoot 'PriceChangeExplainerExtended.iss')
  if ($LASTEXITCODE -ne 0) { throw 'Inno Setup compilation failed.' }
  Write-Host "Installer created under $Output" -ForegroundColor Green
}
finally { Pop-Location }
