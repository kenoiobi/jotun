#!/usr/bin/env bash
# Quick Tailscale expose for local docker compose (api + web ports).
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
sudo docker compose up -d
sudo tailscale up
sudo tailscale serve --bg --set-path / http://127.0.0.1:3000
sudo tailscale serve --bg --set-path /api http://127.0.0.1:3333
