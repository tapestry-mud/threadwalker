$ErrorActionPreference = 'Stop'
$engine = Join-Path $PSScriptRoot 'engine-story/Tapestry.Server.dll'
if (!(Test-Path -LiteralPath $engine)) { throw 'Launch the staged copy in Tapestry-Review-2026-12-20/brackenford.' }
Push-Location -LiteralPath $PSScriptRoot
try {
    Write-Host 'Brackenford | Mudlet localhost 40891 | Ctrl+C to stop'
    dotnet $engine --config server.yaml --packs packs
} finally { Pop-Location }
