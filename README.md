# Music (deploy)

Deploy and docs repo for the self-hosted music player. Application code lives in sibling repos.

## Repos

| Repo | Path | Purpose |
|------|------|---------|
| `music` | this repo | Docker Compose, env examples, volumes |
| `music-web` | `../music-web` | Next.js frontend |
| `music-api` | `../music-api` | Adonis API |

See [PLAN.md](./PLAN.md) for architecture and feature roadmap.

## Prerequisites

- Node.js 24+ (local dev)
- Docker Compose v2
- Sibling checkouts:

```bash
~/code/
├── music/
├── music-web/
└── music-api/
```

## First-time setup

1. Bootstrap Invidious init files (required once for Postgres migrations):

```bash
./scripts/bootstrap-invidious.sh
```

2. Copy env and set secrets at the **repo root**:

```bash
cp ../.env.example ../.env
# set APP_KEY, APP_URL, Spotify credentials, etc.
```

Generate an Adonis app key:

```bash
cd ../music-api
node ace.js generate:key   # writes APP_KEY into ../.env
```

3. Start the stack:

```bash
docker compose up --build
docker compose exec api node ace migration:run   # after schema changes
```

- Web: http://localhost:3000
- API health: http://localhost:3333/health
- DB + audio cache: `../data/` (repo root, Docker only)
- Invidious (internal): http://invidious:3000

## Local development (without Docker)

```bash
# terminal 1
cd ../music-api && npm run dev

# terminal 2
cd ../music-web && npm run dev
```

Edit `../.env` at repo root (secrets + prod URLs). `./run.sh` copies it to `music-api/.env.local` with dev overrides (`tmp/` db, local URLs). Dev and Docker use separate databases.
