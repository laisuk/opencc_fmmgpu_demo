#requires -Version 7.0
<#
.SYNOPSIS
    Copy a previously built OpenCC FMMGPU GitHub Pages deployment into this public Demo repository.
.DESCRIPTION
    Source: <private opencc_fmmgpu checkout>\docs\
    Target: <this demo checkout>\docs\
    Never copies private Git history, Rust code, benchmarks, or development documents.
    Does not run Git commands.
.EXAMPLE
    .\scripts\sync-demo.ps1 -SourceRepo 'C:\Users\bryan\RustroverProjects\opencc_fmmgpu'
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [Parameter(Mandatory = $true)]
    [string] $SourceRepo
)

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$sourceDocs = Join-Path $SourceRepo 'docs'
$targetDocs = Join-Path $repoRoot 'docs'

if (-not (Test-Path -LiteralPath $sourceDocs -PathType Container)) {
    throw "Source deployment directory does not exist: $sourceDocs. Run opencc_webgpu/build.ps1 -DeployDocs first."
}

$sourceDocs = (Resolve-Path -LiteralPath $sourceDocs).Path
if ($sourceDocs -eq $targetDocs) {
    throw 'Source and target deployment directories must be different.'
}

$required = @(
    'index.html',
    'backend.js',
    'cjkEncodingDetector.js',
    'pkg/opencc_webgpu.js',
    'pkg/opencc_webgpu_bg.wasm',
    'pkg/licenses',
    'pdf-helper/load.js',
    'pdf-helper/pdfium_helper_wasm_bg.wasm',
    'pdf-helper/pdfium/pdfium.wasm'
)
foreach ($relative in $required) {
    if (-not (Test-Path -LiteralPath (Join-Path $sourceDocs $relative))) {
        throw "Incomplete source deployment: missing $relative. Build and deploy to source docs/ first."
    }
}

$files = @(
    'index.html',
    'favicon.ico',
    'backend.js',
    'cjkEncodingDetector.js',
    'cpu-profile.html',
    'cpu-profile.js',
    'README.md',
    'RESULTS.md',
    'LICENSE',
    '.nojekyll'
)
$directories = @('pkg', 'pdf-helper')

if ($PSCmdlet.ShouldProcess($targetDocs, 'Synchronize browser demo static deployment')) {
    New-Item -ItemType Directory -Path $targetDocs -Force | Out-Null

    foreach ($directory in $directories) {
        $source = Join-Path $sourceDocs $directory
        $target = Join-Path $targetDocs $directory
        if (Test-Path -LiteralPath $target) {
            Remove-Item -LiteralPath $target -Recurse -Force
        }
        Copy-Item -LiteralPath $source -Destination $target -Recurse -Force
    }

    foreach ($file in $files) {
        $source = Join-Path $sourceDocs $file
        $target = Join-Path $targetDocs $file
        if (Test-Path -LiteralPath $source -PathType Leaf) {
            Copy-Item -LiteralPath $source -Destination $target -Force
        } elseif (Test-Path -LiteralPath $target) {
            # Remove an outdated optional static deployment file.
            Remove-Item -LiteralPath $target -Force
        }
    }
    # Ensure GitHub Pages does not process WASM/JS assets through Jekyll.
    if (-not (Test-Path -LiteralPath (Join-Path $targetDocs '.nojekyll'))) {
        New-Item -ItemType File -Path (Join-Path $targetDocs '.nojekyll') -Force | Out-Null
    }
    Write-Host "Demo assets synchronized to: $targetDocs"
    Write-Host 'Review with: git status --short; git diff --stat'
    Write-Host 'Nothing was committed or pushed.'
}
