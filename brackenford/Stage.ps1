# Assemble the village only. Leave the earlier playtest and both save trees alone.
$ErrorActionPreference = 'Stop'
$source = Split-Path -Parent $PSScriptRoot
$base = Join-Path (Split-Path -Parent $source) 'Tapestry-Review-2026-12-20'
$dest = Join-Path $base 'brackenford'
$world = Join-Path $dest 'packs/@tapestry-mud/threadwalker'
foreach ($path in $world,"$world/scripts/commands","$world/scripts/hooks","$world/scripts/oracle","$dest/packs/@tapestry") {
    New-Item -ItemType Directory -Path $path -Force | Out-Null
}
Copy-Item -LiteralPath "$base/night/packs/@tapestry/core" -Destination "$dest/packs/@tapestry" -Recurse -Force
$core = Join-Path (Split-Path -Parent $source) 'tapestry-packs/packages/@tapestry/core'
foreach ($path in 'scripts/commands/quests.ts','dist/scripts/commands/quests.js') {
    Copy-Item -LiteralPath "$core/$path" -Destination "$dest/packs/@tapestry/core/$path" -Force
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
Write-Host "Staged in $dest"
