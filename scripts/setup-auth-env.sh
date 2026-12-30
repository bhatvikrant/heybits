#!/usr/bin/env bash
# Generates a JWT key pair and sets JWT_PRIVATE_KEY, JWKS and SITE_URL on the LOCAL Convex deployment
# in .env.local, and turns on the test-only sign-in there. `npm run dev:all` must be running.
# Re-running rotates the keys, which signs everyone out.
set -euo pipefail
cd "$(dirname "$0")/.."
grep -q '^VITE_CONVEX_URL=http://127.0.0.1:' .env.local || { echo "This sets up a local deployment only (.env.local points elsewhere)." >&2; exit 1; }
export CONVEX_AGENT_MODE=anonymous
OUT=$(node scripts/gen-auth-keys.mjs)
get() { printf '%s' "$OUT" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.parse(s)[process.argv[1]]))' "$1"; }
npx convex env set JWT_PRIVATE_KEY -- "$(get privateKey)" >/dev/null
npx convex env set JWKS -- "$(get jwks)" >/dev/null
npx convex env set SITE_URL "${SITE_URL:-http://localhost:5173}" >/dev/null
npx convex env set E2E_AUTH 1 >/dev/null
echo "Local auth is set up."
