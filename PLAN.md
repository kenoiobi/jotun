# Music — Self-Hosted Streaming Player

> Living design doc. Updated as decisions are made in conversation.

## Vision

A self-hosted Spotify-like music player, deployed via Docker and accessed through a Cloudflare tunnel. No user accounts — single-instance, trusted access at the network edge.

Songs are sourced from **Invidious** (YouTube audio), cached locally, and served from disk on repeat plays.

The differentiator is **per-song parametric equalization** (one band per audioMotion analyzer bar) with **multiple saved profiles per song**, paired with a **technical live band meter** that maps **1:1** to those same EQ channels.

---

## Core Features

### v1

| Feature | Description |
|---------|-------------|
| **Search** | Find tracks via Invidious |
| **Playback** | Play, pause, seek |
| **Queue** | Client-side play queue |
| **Playlists** | Create, edit, reorder, delete |
| **Audio cache** | Download on first play, stream from cache thereafter |
| **Multi-band EQ** | Per-song parametric EQ — one filter per audioMotion band |
| **Beginner / Advanced EQ** | Toggle between 10-band (mode 8) and 20-band (mode 7); fully isolated |
| **EQ profiles** | Named profiles per song **per tier**; tweaks auto-save as that song's default |
| **EQ bypass** | Global toggle — disable equalization for all playback (flat pass-through) |
| **Band meter** | Live bar/line levels while playing, 1:1 with EQ channels |

### Explicitly out of scope (v1)

- User login / auth
- Social features
- Lyrics
- Offline PWA
- Server-side EQ / baked audio variants
- **Mobile / native apps** — deferred; desktop browser is the target (see [Mobile (deferred)](#mobile-deferred))

---

## Architecture

```mermaid
flowchart LR
  subgraph client [Browser via Cloudflare Tunnel]
    Next[Next.js UI]
    WebAudio[Web Audio API\nEQ + Band meter]
    Next --> WebAudio
  end

  subgraph docker [Docker Compose]
    Adonis[Adonis API]
    Cache[(Audio cache volume)]
    DB[(SQLite or Postgres)]
    Invidious[Invidious instance]
  end

  Next -->|search, playlists, EQ profiles| Adonis
  Next -->|stream cached audio| Adonis
  Adonis --> DB
  Adonis --> Cache
  Adonis -->|resolve + download| Invidious
```

### Responsibility split

| Layer | Owns |
|-------|------|
| **Next.js (frontend)** | UI, playback, Web Audio EQ chain, live band meter, client queue state |
| **Adonis (backend)** | Invidious proxy, search, cache management, audio streaming, playlist CRUD, EQ profile persistence |
| **Invidious** | YouTube metadata + audio stream URLs |
| **Cloudflare tunnel** | External access boundary (replaces auth) |

### Why a dedicated backend (Adonis)

Even without login, Adonis is warranted for:

- Long-running Invidious downloads and retries
- Filesystem-backed audio cache with eviction policy
- Keeping Invidious URL/instance config server-side
- Stable REST API for playlists and EQ profiles

Next.js API routes alone are awkward for background jobs and large disk writes.

---

## Docker Compose (planned)

```yaml
services:
  web:        # Next.js
  api:        # Adonis
  invidious:  # self-hosted (recommended)
  db:         # SQLite file volume OR Postgres
  # optional: redis for job queue / cache index
```

### Repo layout (planned)

**One git repo per service** — no monorepo. Each repo has its own history, tags, and CI. Docker Compose ties them together at deploy time via build contexts / image tags.

| Repo | Owns |
|------|------|
| **`music`** (deploy) | `PLAN.md`, `docker-compose.yml`, volume mounts, tunnel docs |
| **`music-web`** | Next.js app — UI, Web Audio, playback |
| **`music-api`** | Adonis API — cache, Invidious proxy, playlists, EQ persistence |

Local checkout (sibling directories):

```
~/code/
├── music/                  # git: deploy + docs
│   ├── PLAN.md             # this file
│   ├── docker-compose.yml
│   └── data/
│       ├── cache/          # audio files (volume)
│       └── db/             # SQLite (if used)
├── music-web/              # git: Next.js
└── music-api/              # git: Adonis
```

`docker-compose.yml` references sibling paths, e.g. `../music-web` and `../music-api`, or pinned image tags in production.

### Git workflow

#### Per-repo rules

- **Never nest repos** — `music-web` and `music-api` are independent clones, not subfolders inside `music`.
- **Scope commits to one repo** — a change that spans web + api is **two commits** (one per repo), ideally with matching PRs.
- **Deploy repo stays thin** — `music` only commits compose, env examples, and docs; no application source.
- **Branch naming** — `feat/…`, `fix/…`, `chore/…` in each repo independently.
- **Tags / releases** — version and tag `music-web` and `music-api` separately; `docker-compose.yml` pins compatible pairs.

#### Atomic commits

Each commit should be a **single, reviewable unit of work** that could be reverted without collateral damage.

| Do | Don't |
|----|-------|
| One logical change per commit | Mix unrelated fixes (e.g. EQ slider + playlist API) |
| Commit compiles / passes lint in that repo | "WIP" dumps at end of day |
| Include only files that change for that reason | Drive-by refactors bundled with a feature |
| Write a message that states **why** | Vague messages (`fix stuff`, `updates`) |

**Examples (good):**

- `music-api`: `add GET /api/songs/:id/eq with tier query param`
- `music-web`: `wire EqEngine bypass toggle to settings.eq_bypass`
- `music`: `pin api v0.2.0 and web v0.2.0 in compose`

**Cross-repo features** — land as a small commit series:

1. API: schema + endpoint (atomic)
2. Web: client call + UI (atomic)
3. Deploy: compose/env bump if needed (atomic)

Revert order is the reverse. No squashing across repos.

---

## Invidious + Caching Flow

1. **Search** → Adonis proxies Invidious → returns normalized track metadata
2. **Play request** → Adonis checks cache by `videoId`:
   - **Hit** → stream from disk (`GET /api/stream/:id`)
   - **Miss** → fetch audio stream URL from Invidious, download to cache, then stream
3. **Metadata** → title, artist, duration, thumbnail stored in DB on first fetch

### Cache strategy (initial)

- Store as `.opus` or `.m4a` (whatever Invidious exposes cleanly)
- LRU eviction when max size is reached (e.g. 50 GB — TBD)
- Background prefetch: optional, later

### Invidious hosting

**Self-host recommended.** Public instances are flaky and poor fit for a cache-first design.

---

## Main Feature: EQ + Band Meter

### Design principle

The EQ and the visualizer are **one system with two views** of the same bands — not a generic spectrograph bolted onto a separate EQ.

**Band frequencies come from audioMotion** — we do not invent custom Hz values. At init, `audioMotion.getBars()` is the single source of truth for `freq`, `freqLo`, and `freqHi` per channel. EQ filter count = bar count.

- **Not** a scrolling STFT heatmap (spectrogram)
- **Yes** live bar/line levels while playing
- **Technical**, not decorative — Hz labels, dB readouts, grid lines, no gradients/glow

### 1:1 channel mapping

```ts
// Derived at runtime from audioMotion — NOT hand-authored
const bars = audioMotion.getBars()
// each bar: { freq, freqLo, freqHi, value, peak, ... }
```

| Index | EQ | Meter |
|-------|-----|-------|
| `i` | `BiquadFilterNode` @ `bars[i].freq` | Bar `i` = `getEnergy(bars[i].freqLo, bars[i].freqHi)` or `bars[i].value` |

Slider `i` adjusts filter `i` → bar `i` reflects that frequency region.

### audioMotion band modes (reference)

With default `minFreq: 20`, `maxFreq: 22000`, `frequencyScale: 'log'`:

| mode | Type | Bar count | Standard |
|------|------|-----------|----------|
| 8 | Full octave (1/1) | **10** | **Beginner** — daily use |
| 7 | Half octave (1/2) | **20** | **Advanced** — fine tweaks when needed |
| 6 | Third octave (1/3) | 31 | ANSI / pro audio |
| 5 | Quarter octave (1/4) | 42 | Very fine |
| 1–4 | 1/6 – 1/24 octave | 60–240 | Overkill for EQ UI |

### Beginner vs Advanced (decided)

Two EQ tiers, **completely isolated** — beginner settings never convert to or from advanced.

| Tier | audioMotion `mode` | Bands | Use |
|------|-------------------|-------|-----|
| **Beginner** | 8 | 10 | Default — most listening |
| **Advanced** | 7 | 20 | Occasional fine-tuning |

- UI toggle: `[ Beginner (10) | Advanced (20) ]`
- Switching tier rebuilds the filter chain and meter; **no profile migration**
- Each song has its **own default EQ per tier** (beginner default ≠ advanced default)
- On play: load that song's default profile for the active tier (flat if none saved yet)
- **Auto-save as default**: when the user adjusts EQ, persist immediately as that song's default for the current tier (debounced)

### EQ bypass (decided)

Toggle to **disable equalization completely** — flat, unprocessed audio.

| State | Audio path | Sliders | Saved profile |
|-------|------------|---------|---------------|
| **EQ on** (default) | `source → EQ chain → destination` | Active | Auto-saved on tweak |
| **EQ off** (bypass) | `source → destination` (skips filters) | Disabled / grayed | **Unchanged** — restored when re-enabled |

- UI: toggle switch e.g. `EQ On | Off` near the tier selector
- **Global** — one setting for the whole app, not per song; persists across songs and restarts
- Stored in `settings.eq_bypass` (server) or `localStorage` (client); applies until user toggles back
- Per-song EQ profiles remain saved but are **not applied** while bypass is on
- Auto-save does **not** run while bypassed (no accidental flat profile overwrite)
- Band meter still runs; shows flat spectrum when bypassed (post-EQ tap = pass-through)

```ts
// EqEngine bypass — reconnect graph, don't zero gains
eqEngine.setBypass(enabled: boolean)
// enabled=true → route source directly to destination
// enabled=false → route source through filter chain
```

```ts
// Separate profile namespaces — never cross-pollinate
eq_profiles: { songId, tier: 'beginner' | 'advanced', bands, isDefault: true }
// one isDefault per (songId, tier) — the "last tweaked" state
```

### Band frequencies — Beginner (mode 8, `ansiBands: true`)

ANSI / IEC preferred 1/1-octave centers (what audioMotion displays on the log scale):

| # | Center (Hz) | freqLo | freqHi |
|---|-------------|--------|--------|
| 1 | 31.5 | ~22.4 | ~44.7 |
| 2 | 63 | ~44.7 | ~89.1 |
| 3 | 125 | ~89.1 | ~178 |
| 4 | 250 | ~178 | ~354 |
| 5 | 500 | ~354 | ~707 |
| 6 | 1000 | ~707 | ~1410 |
| 7 | 2000 | ~1410 | ~2820 |
| 8 | 4000 | ~2820 | ~5660 |
| 9 | 8000 | ~5660 | ~11300 |
| 10 | 16000 | ~11300 | ~22600 |

### Band frequencies — Advanced (mode 7, `ansiBands: true`)

20 half-octave ANSI centers: 28, 35.5, 56, 71, 100, 140, 200, 315, 400, 630, 800, 1250, 1600, 2500, 3150, 4500, 6300, 9000, 14000, 18000 Hz.

### audioMotion config (both tiers)

```ts
{
  mode: tier === 'beginner' ? 8 : 7,
  ansiBands: true,          // ISO preferred centers
  frequencyScale: 'log',
  minFreq: 20,
  maxFreq: 22000,
  useCanvas: false,         // custom technical canvas
  connectSpeakers: false,
  fftSize: 8192,
  // disable pretty effects:
  gradient: 'prism',        // irrelevant when useCanvas: false
  showPeaks: false,
  ledBars: false,
  lumiBars: false,
}
```

### Web Audio signal chain

```text
EQ on:
  audio → MediaElementSource → [band 0] → … → [band N-1] → destination
                                                          └→ audioMotion → canvas

EQ bypassed:
  audio → MediaElementSource ─────────────────────────────→ destination
                                                          └→ audioMotion → canvas
```

Each band filter: `type: 'peaking'`, fixed `frequency`, adjustable `gain` + `Q`.

**audioMotion** taps the post-EQ signal via `connectInput()` on a shared `AudioContext`. It does not drive speakers (`connectSpeakers: false`).

### Band meter — `audioMotion-analyzer` (chosen)

**Package:** [audioMotion-analyzer](https://github.com/hvianna/audioMotion-analyzer) — used **headless** for FFT analysis, not its built-in pretty UI.

| Setting | Value | Why |
|---------|-------|-----|
| `mode` | `8` or `7` | Beginner (10) or Advanced (20) |
| `ansiBands` | `true` | ISO preferred centers |
| `useCanvas` | `false` | We draw our own technical canvas |
| `connectSpeakers` | `false` | EQ chain already routes to destination |
| `audioCtx` | shared | Same context as EQ filters |
| `fftSize` | `8192` (default) | High frequency resolution for band integration |

**Init** — build EQ from audioMotion bands:

```ts
const bars = audioMotion.getBars()
// create one BiquadFilterNode per bar at bars[i].freq
```

**Per-frame loop** (via `onCanvasDraw` or `requestAnimationFrame`):

```ts
const bars = audioMotion.getBars()
for (let i = 0; i < bars.length; i++) {
  levels[i] = audioMotion.getEnergy(bars[i].freqLo, bars[i].freqHi)
  // or use bars[i].value directly (0–1, already integrated)
}
// draw N technical bars from levels[]
```

- `getBars()` defines band layout **and** drives EQ filter placement
- `freqLo` / `freqHi` per bar come from audioMotion's octave-band math (not our Q-derived windows)
- EQ `Q` is a separate per-band gain/shape control on top of the fixed center frequency
- Built-in gradients, LED bars, peaks: **disabled** — technical UI only

### Analyser tap placement

| Tap | Shows | Status |
|-----|-------|--------|
| **Post-EQ** (default) | What you hear; bars align with slider effect | v1 |
| **Pre-EQ** (optional) | Source spectrum vs processed; ghost overlay | v2 |

### EQ profiles (persistence)

Stored server-side in Adonis, applied client-side via Web Audio.

**v1 model:** one auto-managed default per `(songId, tier)`. Named alternate profiles (e.g. "Bass boost") are optional later.

```ts
{
  songId: string,
  tier: 'beginner' | 'advanced',   // isolated — never shared
  bands: { freq: number, gain: number, q: number }[],  // 10 or 20 entries
  isDefault: true,                 // one per (songId, tier)
  updatedAt: string
}
```

**Load on play:** `GET /api/songs/:id/eq?tier=beginner` → apply or flat EQ if 404.

**Auto-save on tweak:** `PUT /api/songs/:id/eq` (debounced ~500ms) → upsert default for that tier.

---

## Frontend Module Plan

```text
audioMotion       ← band layout via getBars(); FFT via getEnergy()
EqEngine          ← N BiquadFilterNodes, N = bars.length, centers from getBars()
BandMeterCanvas   ← custom technical canvas, one bar per getBars() entry
useAudioGraph     ← hook: audio → EQ → destination + audioMotion tap
useEqTier         ← beginner/advanced toggle, graph rebuild, tier-scoped load/save
```

**Dependencies (frontend audio):**

| Package | Role |
|---------|------|
| `audiomotion-analyzer` | Band frequencies (`getBars()`), analysis (`getEnergy()`) |
| Custom `EqEngine` | N-band filter chain, centers synced to `getBars()` |
| Custom canvas | Technical bar/line meter, one bar per audioMotion band |

---

## Library Investigation (conclusions)

### Band meter — decided

**`audioMotion-analyzer`** (headless + custom canvas). See [Main Feature → Band meter](#band-meter--audiomotion-analyzer-chosen) above.

### Visualizers — evaluated

| Library | Fit | Notes |
|---------|-----|-------|
| **`audioMotion-analyzer`** | **Chosen** | `getEnergy(lo, hi)` for custom Hz ranges; `connectInput()` post-EQ; `useCanvas: false` |
| `@tkhdev/react-audio-visualizer` | Rejected | Owns audio graph (no EQ insert); `frequency-bands` hardcoded to 32 linear FFT bins |
| `react-audio-visualize` | Rejected | Live mode is MediaRecorder-only; bars sized by canvas width, not Hz |
| `waviz` | Rejected | `numBars` samples linear FFT bins, not arbitrary Hz windows |
| `wavesurfer.js` Spectrogram | Skip | STFT heatmap, not live 1:1 band meter |
| `react-audio-spectrogram-player` | Skip | Precomputed mel spectrogram, WAV-focused, bundles own player |
| `react-hifi` | Skip | Has EQ + viz but unmaintained (2020), React 16 |

### Equalizers — evaluated

| Library | Fit | Notes |
|---------|-----|-------|
| `weq8` | Partial | Best parametric EQ lib (Ableton EQ Eight style); **max 8 bands**, not 13 |
| `web-audio-hooks` | Building block | `useBiquadFilter` for DIY 13-filter chain |
| `react-hifi` Equalizer | Skip | Stale |
| **Custom 13-filter chain** | **Chosen** | ~30–50 lines; full control; no library hits 13 bands |

### EQ placement — decided

**Client-side only.**

| | Client (Web Audio) | Server (FFmpeg / transcode) |
|--|-------------------|----------------------------|
| Latency | ~0 ms interactive | Buffer + encode/decode |
| Profile switching | Instant | Re-process or multiple cached files |
| Storage | One file per song | One file per profile if baked |
| CPU | User's device | Docker host 24/7 |

Server-side EQ only makes sense for dumb output devices or offline rendered masters — neither applies here.

---

## Data Model (minimal)

```
songs          id, invidious_video_id, title, artist, duration, cached_path, cached_at
playlists      id, name, created_at
playlist_songs playlist_id, song_id, position
eq_profiles    id, song_id, tier (beginner|advanced), bands_json, is_default, updated_at
               UNIQUE (song_id, tier) WHERE is_default  -- one default per song per tier
settings       cache_max_gb, invidious_url, eq_bypass (bool, global), ...
```

No `users` table.

---

## UI Sketch (band meter + EQ)

```text
[ Beginner (10) | Advanced (20) ]     EQ [ ON | OFF ]

  dB
  0 ┤
 -6 ┤  ▄     ▄▄
-12 ┤ ▐█▌   ▐██▌  ▄
-24 ┤ ▐█▌ ▄ ▐███▌ ▐█▌
    └────────────────────────────→ Hz
     [10 or 20 sliders directly under each bar]
```

Per channel: center frequency (Hz), current EQ gain (dB), live level in band (dB). Monospace numbers, log-spaced X axis.

---

## Mobile (deferred)

Desktop browser only for v1. Same Next.js app via Cloudflare tunnel on a large screen / laptop.

Mobile (responsive web, PWA, Capacitor APK) discussed and **parked** — WebView/APK does not solve iOS background audio; not worth parallel work until desktop is solid.

---

## Open Decisions

| # | Question | Status |
|---|----------|--------|
| 1 | **Band frequencies** | **Decided** — from audioMotion `getBars()`, ANSI log scale |
| 2 | **Beginner / Advanced tiers** | **Decided** — mode 8 (10) / mode 7 (20), fully isolated |
| 3 | **EQ auto-save** | **Decided** — tweaks auto-persist as per-song default per tier |
| 3b | **EQ bypass toggle** | **Decided** — global, persisted; skips filter chain; per-song profiles preserved |
| 4 | **Invidious** — self-host in compose stack or external instance? | TBD (self-host recommended) |
| 5 | **Database** — SQLite (simplest single-user) vs Postgres? | TBD |
| 6 | **Audio format** — Opus (smaller) vs AAC (broader support)? | TBD |
| 7 | **Cache max size** | TBD |
| 8 | **Default Q values** per band (EQ shaping, separate from analyzer windows) | TBD |
| 9 | **Named EQ profiles** (beyond auto-default) | TBD (v2?) |

---

## Implementation Phases (planned)

### Phase 0 — Scaffold
- [ ] Docker Compose (web + api + invidious + volumes)
- [ ] Adonis API skeleton
- [ ] Next.js app shell

### Phase 1 — Playback + cache
- [ ] Invidious search proxy
- [ ] Download + cache on first play
- [ ] Audio streaming endpoint
- [ ] Basic player UI (play/pause/seek)

### Phase 2 — Library
- [ ] Playlist CRUD
- [ ] Search UI
- [ ] Queue

### Phase 3 — EQ + band meter (core feature)
- [ ] audioMotion headless setup (ansiBands, shared AudioContext)
- [ ] Beginner/Advanced tier toggle (mode 8 ↔ 7, graph rebuild)
- [ ] `EqEngine` — N filters from `getBars()` center frequencies + bypass toggle
- [ ] `BandMeterCanvas` — custom technical canvas synced to `getBars()`
- [ ] EQ auto-save/load via Adonis — per `(songId, tier)`, isolated defaults

### Phase 4 — Polish
- [ ] Cache management UI (size, clear)
- [ ] Pre-EQ ghost overlay (optional)
- [ ] Cloudflare tunnel docs

---

## Changelog

| Date | Update |
|------|--------|
| 2026-06-07 | Initial plan: architecture, Invidious caching, 13-band EQ, library investigation, client-side EQ decision |
| 2026-06-07 | Visualizer: live bar/line levels (not STFT spectrogram) |
| 2026-06-07 | Band meter must map 1:1 to EQ channels; shared `bands.ts`; custom meter over generic libs |
| 2026-06-07 | Deep library review on GitHub; **`audioMotion-analyzer`** chosen (headless `getEnergy()` + custom canvas) |
| 2026-06-07 | Band frequencies from audioMotion `getBars()`; default **mode 8 ANSI** (10 bands: 31.5–16k Hz) |
| 2026-06-07 | **Beginner (10) / Advanced (20)** tiers; fully isolated EQ; auto-save per-song default per tier |
| 2026-06-07 | **EQ bypass** toggle — session-only flat pass-through; saved profile untouched |
| 2026-06-07 | EQ bypass is **global** (not per song); persisted in settings |
| 2026-06-07 | **Mobile deferred** — desktop browser only for v1 |
| 2026-06-07 | **Git per repo** — separate `music`, `music-web`, `music-api` repos; atomic commit conventions |
