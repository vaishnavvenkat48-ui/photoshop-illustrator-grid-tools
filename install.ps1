# Installs the GridMaker panel for Photoshop and Illustrator (Windows).
# Usage:  powershell -ExecutionPolicy Bypass -File install.ps1
# Then restart the apps and open Window > Extensions > GridMaker.
param([string]$Dest = "$env:APPDATA\Adobe\CEP\extensions\com.gridmaker.panel")
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

if (Test-Path $Dest) { Remove-Item -Recurse -Force $Dest }
New-Item -ItemType Directory -Force $Dest | Out-Null
if (Test-Path "$root\panel") {   # run from the repository
    Copy-Item "$root\panel\*" $Dest -Recurse
    Copy-Item "$root\GridMaker.jsx", "$root\EffectPresets.jsx" "$Dest\jsx"
} else {                         # run from the release zip, which ships the assembled panel
    Copy-Item "$root\com.gridmaker.panel\*" $Dest -Recurse
}
Write-Host "Panel copied to $Dest"

if (-not $PSBoundParameters.ContainsKey('Dest')) {
    # The panel is not Adobe-signed, so the apps only load it with PlayerDebugMode on.
    foreach ($v in 9..13) {
        $key = "HKCU:\Software\Adobe\CSXS.$v"
        if (-not (Test-Path $key)) { New-Item $key | Out-Null }
        Set-ItemProperty $key -Name PlayerDebugMode -Value 1 -Type String
    }
    Write-Host 'Enabled unsigned panels (PlayerDebugMode) for CSXS 9-13.'
    Write-Host 'Restart Photoshop / Illustrator, then open Window > Extensions > GridMaker.'
}
