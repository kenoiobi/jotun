# Jotun (monorepo)

Self-hosted music player: Next.js web app, Adonis API, yt-dlp audio cache.

## Layout

```
.
├── apps/api/          # Adonis API (yt-dlp, cache, playlists, EQ, Spotify)
├── apps/web/          # Next.js player UI
├── data/              # Docker volumes (db + audio cache) — gitignored contents
├── scripts/           # Stack helpers (Tailscale, etc.)
├── docker-compose.yml
├── proxy.mjs          # Single-port reverse proxy for Tailscale Serve
├── run.sh             # Local dev (API + web)
├── PLAN.md            # Architecture / roadmap
└── docs/COMMITS.md    # How we write atomic commits
```

## Setup

```bash
cp .env.example .env
# set APP_KEY (from apps/api: node ace.js generate:key), Spotify creds, etc.

# Docker
docker compose up --build
docker compose exec api node ace migration:run   # after schema changes

# Local dev
./run.sh
```

- Web: http://localhost:3000  
- API health: http://localhost:3333/health  

See [PLAN.md](./PLAN.md) for features and [docs/COMMITS.md](./docs/COMMITS.md) for commit style.

## History

This repo was merged from three local git trees (`music-api`, `music-web`, deploy) via `git subtree`, so older commits under `apps/*` and `deploy/` are preserved. Pre-merge checkouts may still exist in `.legacy/` (gitignored); safe to delete once you’re happy with the monorepo.
