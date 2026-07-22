#!/usr/bin/env bash
# Print this machine's Tailscale HTTPS base URL (no trailing slash).
set -euo pipefail

if ! command -v tailscale >/dev/null 2>&1; then
  echo "tailscale not installed" >&2
  exit 1
fi

dns="$(tailscale status --json | node -e "
  let d = '';
  process.stdin.on('data', (c) => (d += c));
  process.stdin.on('end', () => {
    const j = JSON.parse(d);
    const name = j.Self?.DNSName ?? '';
    process.stdout.write(name.replace(/\\.\$/, ''));
  });
")"

if [[ -z "$dns" ]]; then
  echo "Could not read Tailscale DNS name. Is tailscale up?" >&2
  exit 1
fi

echo "https://${dns}"
