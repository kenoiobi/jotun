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

2. Copy env and set secrets:

```bash
cp .env.example .env
# set APP_KEY, INVIDIOUS_* values
```

Generate an Adonis app key from `music-api`:

```bash
cd ../music-api
node ace generate:key
```

3. Start the stack:

```bash
docker compose up --build
```

- Web: http://localhost:3000
- API health: http://localhost:3333/api/health
- Invidious (internal): http://invidious:3000

## Local development (without Docker)

```bash
# terminal 1
cd ../music-api && npm run dev

# terminal 2
cd ../music-web && npm run dev
```

Copy `.env.example` to `.env` in each app repo as needed.
