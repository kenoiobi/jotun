import { mkdir, stat, unlink } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import env from '#start/env'
import app from '@adonisjs/core/services/app'
import { DateTime } from 'luxon'
import Song from '#models/song'
import YtDlpService from '#services/yt_dlp_service'

const DEFAULT_CACHE_MAX_GB = 5

export default class CacheService {
  #cacheDir: string
  #maxBytes: number
  #ytDlp = new YtDlpService()

  constructor() {
    this.#cacheDir = env.get('CACHE_DIR') ?? app.tmpPath('cache')
    const maxGb = env.get('CACHE_MAX_GB') ?? DEFAULT_CACHE_MAX_GB
    this.#maxBytes = maxGb * 1024 ** 3
  }

  async ensureCacheDir() {
    await mkdir(this.#cacheDir, { recursive: true })
  }

  async ensureCached(song: Song): Promise<Song> {
    if (song.cachedPath && existsSync(song.cachedPath)) {
      song.cachedAt = DateTime.now()
      await song.save()
      return song
    }

    await this.ensureCacheDir()
    await this.#evictUntilUnderLimit()

    const cachedPath = await this.#ytDlp.downloadAudio(song.invidiousVideoId, this.#cacheDir)

    song.cachedPath = cachedPath
    song.cachedAt = DateTime.now()
    await song.save()

    await this.#evictUntilUnderLimit()

    return song
  }

  async #evictUntilUnderLimit() {
    while ((await this.#totalCacheBytes()) > this.#maxBytes) {
      const evicted = await this.#evictOldest()
      if (!evicted) {
        break
      }
    }
  }

  async #evictOldest() {
    const oldest = await Song.query()
      .whereNotNull('cached_path')
      .orderBy('cached_at', 'asc')
      .first()

    if (!oldest?.cachedPath) {
      return false
    }

    if (existsSync(oldest.cachedPath)) {
      await unlink(oldest.cachedPath)
    }

    oldest.cachedPath = null
    oldest.cachedAt = null
    await oldest.save()

    return true
  }

  async #totalCacheBytes() {
    const songs = await Song.query().whereNotNull('cached_path')
    let total = 0

    for (const song of songs) {
      if (!song.cachedPath || !existsSync(song.cachedPath)) {
        if (song.cachedPath) {
          song.cachedPath = null
          song.cachedAt = null
          await song.save()
        }
        continue
      }

      const fileStat = await stat(song.cachedPath)
      total += fileStat.size
    }

    return total
  }
}
