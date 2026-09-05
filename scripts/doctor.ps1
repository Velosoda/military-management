$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    & corepack pnpm run doctor
    exit $LASTEXITCODE
} finally { Pop-Location }
