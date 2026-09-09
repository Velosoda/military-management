#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
command -v node >/dev/null || { echo 'Install Node >=20.11.0 <25.' >&2; exit 1; }
command -v corepack >/dev/null || { echo 'Install Corepack for the pinned pnpm version.' >&2; exit 1; }
node scripts/bootstrap.mjs
corepack pnpm install --frozen-lockfile
corepack pnpm run doctor
corepack pnpm check
echo 'Database and shell setup validated. Run corepack pnpm dev. Gameplay scenarios await ENV-06.'
