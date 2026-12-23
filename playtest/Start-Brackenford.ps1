$ErrorActionPreference = 'Stop'
$engine = Join-Path $PSScriptRoot 'engine-story/Tapestry.Server.dll'
if (!(Test-Path -LiteralPath $engine)) { throw 'Launch the staged copy in Tapestry-Review-2026-12-20/brackenford.' }
Push-Location -LiteralPath $PSScriptRoot
try {
    $port = (Select-String -Path server.yaml -Pattern 'telnet_port:\s*(\d+)').Matches[0].Groups[1].Value
    Write-Host "Brackenford | Mudlet localhost $port | Ctrl+C to stop"
    dotnet $engine --config server.yaml --packs packs
} finally { Pop-Location }
