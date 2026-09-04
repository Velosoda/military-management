$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
  throw 'Node.js 20+ is required. Install Node 20 LTS or newer before running the bootstrap.'
}

$nodeVersion = (& node -p "process.versions.node")
$major = [int]($nodeVersion.Split('.')[0])
if ($major -lt 20 -or $major -ge 25) {
  throw "Unsupported Node.js version: $nodeVersion. Use Node 20-24 before running bootstrap."
}

if (Get-Command pnpm -ErrorAction SilentlyContinue) {
  & pnpm install
} else {
  & npx --yes pnpm@9.15.0 install
}

& node .\scripts\bootstrap.mjs
& node .\scripts\doctor.mjs
