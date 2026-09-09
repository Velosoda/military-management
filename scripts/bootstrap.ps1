$ErrorActionPreference = 'Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Install Node >=20.11.0 <25.' }
    if (-not (Get-Command corepack -ErrorAction SilentlyContinue)) { throw 'Install Corepack to run the pinned pnpm version.' }
    & node ./scripts/bootstrap.mjs
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & corepack pnpm install --frozen-lockfile
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & corepack pnpm run doctor
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    & corepack pnpm check
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    Write-Output 'Database and shell setup validated. Run corepack pnpm dev. Gameplay scenarios await ENV-06.'
} finally { Pop-Location }
