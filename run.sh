#!/usr/bin/env bash
# Local dev — syncs repo root .env into app dirs, then starts API + web.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API="$ROOT/apps/api"
WEB="$ROOT/apps/web"
ENV="$ROOT/.env"

if [[ ! -f "$ENV" ]]; then
  echo "Missing $ENV — run: cp .env.example .env" >&2
  exit 1
fi

# API: root .env → .env.local, with dev overrides
cp "$ENV" "$API/.env.local"
{
  echo ""
  echo "# Dev overrides (from run.sh)"
  echo "NODE_ENV=development"
  echo "HOST=localhost"
  echo "APP_URL=http://127.0.0.1:3333"
  echo "SPOTIFY_WEB_APP_URL=http://127.0.0.1:3000"
  echo "SQLITE_PATH=./tmp/db.sqlite3"
  echo "CACHE_DIR=./tmp/cache"
} >>"$API/.env.local"

# Web: NEXT_PUBLIC_* from root .env
grep -E '^(NEXT_PUBLIC_|API_INTERNAL_|TAILSCALE_)' "$ENV" >"$WEB/.env.local" || true
if ! grep -q '^NEXT_PUBLIC_API_URL=' "$WEB/.env.local" 2>/dev/null; then
  echo "NEXT_PUBLIC_API_URL=http://127.0.0.1:3333" >>"$WEB/.env.local"
fi
# Local dev talks directly to API, not same-origin rewrites
if grep -q '^NEXT_PUBLIC_API_URL=same-origin' "$WEB/.env.local"; then
  sed -i 's|^NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=http://127.0.0.1:3333|' "$WEB/.env.local"
fi

api_pid=""
stop_api() {
  if [[ -n "$api_pid" ]]; then
    kill "$api_pid" 2>/dev/null || true
    wait "$api_pid" 2>/dev/null || true
  fi
}
trap stop_api EXIT INT TERM

echo "Synced $ENV → apps/api/.env.local, apps/web/.env.local"
echo "Starting API (background) → http://127.0.0.1:3333"
(cd "$API" && npm run dev) &
api_pid=$!

echo "Starting web (foreground) → http://127.0.0.1:3000"
echo "Press Ctrl+C to stop both."
cd "$WEB"
npm run dev
