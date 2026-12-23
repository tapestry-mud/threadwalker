# Assemble the village only. Leave the earlier playtest and both save trees alone.
# -Dest stages somewhere else (a test boot, say). -Core picks which core pack to copy:
# the default is the previous build's core with this repo's quests command laid over it.
param(
    [string]$Dest,
    [string]$Core,
    [int]$TelnetPort = 0
)
$ErrorActionPreference = 'Stop'
$source = Split-Path -Parent $PSScriptRoot
$base = Join-Path (Split-Path -Parent $source) 'Tapestry-Review-2026-12-20'
$dest = if ($Dest) { $Dest } else { Join-Path $base 'brackenford' }
$world = Join-Path $dest 'packs/@tapestry-mud/threadwalker'
# Content moves between folders as it is reworked. Start the pack copy clean so a moved
# file cannot linger and load twice. Saves live beside packs, not inside, and are untouched.
if (Test-Path -LiteralPath $world) { Remove-Item -LiteralPath $world -Recurse -Force }
foreach ($path in $world,"$world/scripts/commands","$world/scripts/hooks","$world/scripts/oracle","$dest/packs/@tapestry") {
    New-Item -ItemType Directory -Path $path -Force | Out-Null
}
$repoCore = Join-Path (Split-Path -Parent $source) 'tapestry-packs/packages/@tapestry/core'
if ($Core) {
    $staged = Join-Path $dest 'packs/@tapestry/core'
    if (Test-Path -LiteralPath $staged) { Remove-Item -LiteralPath $staged -Recurse -Force }
    Copy-Item -LiteralPath $Core -Destination "$dest/packs/@tapestry" -Recurse -Force
} else {
    Copy-Item -LiteralPath "$base/night/packs/@tapestry/core" -Destination "$dest/packs/@tapestry" -Recurse -Force
    foreach ($path in 'scripts/commands/quests.ts','dist/scripts/commands/quests.js') {
        Copy-Item -LiteralPath "$repoCore/$path" -Destination "$dest/packs/@tapestry/core/$path" -Force
    }
}
foreach ($path in 'pack.yaml','properties.yml','scripts','quests','help','areas') {
    Copy-Item -LiteralPath "$PSScriptRoot/$path" -Destination $world -Recurse -Force
}
foreach ($path in 'strings','tags.yml','help/motd.yaml','help/colorpalette.yaml','scripts/commands/motd.js','scripts/hooks/palette.js','scripts/commands/colorpalette.js') {
    Copy-Item -LiteralPath "$source/$path" -Destination (Split-Path -Parent "$world/$path") -Recurse -Force
}
foreach ($path in 'Start-Brackenford.ps1','server.yaml','tapestry-boot.yaml') {
    Copy-Item -LiteralPath "$PSScriptRoot/$path" -Destination $dest -Force
}
if ($TelnetPort -gt 0) {
    $config = Join-Path $dest 'server.yaml'
    (Get-Content -LiteralPath $config -Raw).
        Replace('telnet_port: 40891', "telnet_port: $TelnetPort").
        Replace('websocket_port: 40892', "websocket_port: $($TelnetPort + 1)") |
        Set-Content -LiteralPath $config -NoNewline
}
Write-Host "Staged in $dest"
