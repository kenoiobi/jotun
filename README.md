# music-api

Adonis API for the self-hosted music player.

## Responsibilities

- YouTube search and metadata via yt-dlp
- Audio cache and streaming
- Playlist CRUD
- EQ profile persistence

## Requirements

- [yt-dlp](https://github.com/yt-dlp/yt-dlp) on `PATH` (or set `YT_DLP_PATH` in `.env`)
- `ffmpeg` recommended for some audio formats

## Development

```bash
npm install
cp .env.example .env
node ace generate:key   # set APP_KEY in .env
node ace migration:run
npm run dev
```

Health check: http://localhost:3333/api/health

## Docker

Built from this repo's `Dockerfile` (includes yt-dlp + ffmpeg), referenced by the `music` deploy repo compose file.
