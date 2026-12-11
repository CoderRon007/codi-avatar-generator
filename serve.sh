#!/usr/bin/env bash
# Start the dev server on :3000 (Coder preview app port).
set -euo pipefail
cd "$(dirname "$0")"
[ -d node_modules ] || npm install
exec npm run dev
