#!/usr/bin/env bash
# Start API, web, and proxy in the background (for Tailscale access).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
API="$ROOT/apps/api"
WEB="$ROOT/apps/web"
SCRIPTS="$ROOT/scripts"
PROXY_PORT="${PROXY_PORT:-8787}"
LOG_DIR="${LOG_DIR:-/tmp/music-stack}"
mkdir -p "$LOG_DIR"

configure_web_env() {
  local env_file="$WEB/.env.local"
  if [[ -f "$env_file" ]] && grep -q '^NEXT_PUBLIC_API_URL=same-origin' "$env_file"; then
    return
  fi
  if [[ -f "$env_file" ]]; then
    if grep -q '^NEXT_PUBLIC_API_URL=' "$env_file"; then
      sed -i 's|^NEXT_PUBLIC_API_URL=.*|NEXT_PUBLIC_API_URL=same-origin|' "$env_file"
    else
      echo "NEXT_PUBLIC_API_URL=same-origin" >>"$env_file"
    fi
  else
    echo "NEXT_PUBLIC_API_URL=same-origin" >"$env_file"
  fi
  echo "Set NEXT_PUBLIC_API_URL=same-origin in apps/web/.env.local"
}

stop_web() {
  pkill -f "apps/web.*next dev" 2>/dev/null || true
  pkill -f "apps/web.*next start" 2>/dev/null || true
  pkill -f "music-web.*next dev" 2>/dev/null || true
  pkill -f "music-web.*next start" 2>/dev/null || true
  pkill -f "standalone/server.js" 2>/dev/null || true
  pkill -f "next-server" 2>/dev/null || true
  sleep 1
}

build_web_if_needed() {
  if [[ ! -f "$WEB/.next/BUILD_ID" ]] || [[ "$WEB/.env.local" -nt "$WEB/.next/BUILD_ID" ]]; then
    echo "Building apps/web (embeds NEXT_PUBLIC_API_URL from .env.local)..."
    (cd "$WEB" && npm run build) >>"$LOG_DIR/web.log" 2>&1
    mkdir -p "$WEB/.next/standalone/.next"
    cp -r "$WEB/.next/static" "$WEB/.next/standalone/.next/static"
    cp -r "$WEB/public" "$WEB/.next/standalone/public"
  fi
}

start_api() {
  if curl -sf "http://127.0.0.1:3333/health" >/dev/null 2>&1; then
    echo "API already running on :3333"
    return
  fi
  if [[ ! -f "$API/build/bin/server.js" ]]; then
    echo "Missing $API/build/bin/server.js — run: cd apps/api && npm run build" >&2
    exit 1
  fi
  nohup bash -c "cd '$API' && node --env-file=.env build/bin/server.js" >>"$LOG_DIR/api.log" 2>&1 &
  echo "Started API (log: $LOG_DIR/api.log)"
}

start_web() {
  stop_web
  build_web_if_needed
  nohup bash -c "cd '$WEB/.next/standalone' && PORT=3000 HOSTNAME=127.0.0.1 node server.js" >>"$LOG_DIR/web.log" 2>&1 &
  echo "Started web production server (log: $LOG_DIR/web.log)"
}

start_proxy() {
  if curl -sf "http://127.0.0.1:${PROXY_PORT}/health" >/dev/null 2>&1; then
    echo "Proxy already running on :${PROXY_PORT}"
    return
  fi
  pkill -f "proxy.mjs" 2>/dev/null || true
  sleep 0.5
  nohup node "$ROOT/proxy.mjs" >>"$LOG_DIR/proxy.log" 2>&1 &
  echo "Started proxy on :${PROXY_PORT} (log: $LOG_DIR/proxy.log)"
}

verify_tailscale() {
  if ! command -v tailscale >/dev/null 2>&1; then
    return
  fi
  if ! tailscale serve status 2>&1 | grep -q ":${PROXY_PORT}"; then
    echo "WARNING: Tailscale Serve is not pointing at :${PROXY_PORT}"
    echo "  Run: sudo tailscale serve --bg http://127.0.0.1:${PROXY_PORT}"
  fi
}

wait_for() {
  local url="$1"
  local label="$2"
  local i
  for i in $(seq 1 30); do
    if curl -sf "$url" >/dev/null 2>&1; then
      echo "$label ready"
      return 0
    fi
    sleep 1
  done
  echo "$label failed to start — check $LOG_DIR" >&2
  return 1
}

configure_web_env
start_api
start_web
start_proxy

wait_for "http://127.0.0.1:3333/health" "API"
wait_for "http://127.0.0.1:3000" "Web"
wait_for "http://127.0.0.1:${PROXY_PORT}/health" "Proxy"
wait_for "http://127.0.0.1:3000/health" "Web API rewrite"

TAILSCALE_URL="$("$SCRIPTS/tailscale-url.sh" 2>/dev/null || true)"
verify_tailscale

echo
echo "Stack running (API via same-origin rewrites):"
echo "  Web   → http://127.0.0.1:3000"
echo "  API   → http://127.0.0.1:3333/health"
echo "  Proxy → http://127.0.0.1:${PROXY_PORT}"
if [[ -n "$TAILSCALE_URL" ]]; then
  echo "  Phone → ${TAILSCALE_URL}"
  echo "  (run: sudo tailscale serve --bg http://127.0.0.1:${PROXY_PORT})"
fi
