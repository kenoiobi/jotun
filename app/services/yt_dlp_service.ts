import { readdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import YtDlpError from '#exceptions/yt_dlp_error'
import SearchCacheService from '#services/search_cache_service'
import { parseYoutubeVideoId } from '../utils/youtube_url.js'
import env from '#start/env'

const SEARCH_LIMIT = 15
const SEARCH_TIMEOUT_MS = 60_000
const METADATA_TIMEOUT_MS = 60_000
const DOWNLOAD_TIMEOUT_MS = 5 * 60_000

type YtDlpThumbnail = {
  url?: string
  width?: number
}

type YtDlpFlatEntry = {
  _type?: string
  id?: string
  title?: string
  uploader?: string
  channel?: string
  duration?: number
  thumbnails?: YtDlpThumbnail[]
  thumbnail?: string
}

type YtDlpPlaylistJson = {
  entries?: YtDlpFlatEntry[]
}

type YtDlpVideoJson = {
  id: string
  title: string
  uploader?: string
  channel?: string
  duration?: number
  thumbnail?: string
  thumbnails?: YtDlpThumbnail[]
}

export type SearchResult = {
  videoId: string
  title: string
  artist: string
  duration: number
  thumbnailUrl: string | null
}

export type VideoMetadata = {
  videoId: string
  title: string
  artist: string
  duration: number
  thumbnailUrl: string | null
}

export type SearchResponse = {
  results: SearchResult[]
  cached: boolean
}

export default class YtDlpService {
  #searchCache = SearchCacheService.shared()

  async search(query: string, options?: { skipCache?: boolean }): Promise<SearchResponse> {
    const videoId = parseYoutubeVideoId(query)
    if (videoId) {
      return this.#resolveVideoSearch(query, videoId)
    }

    if (!options?.skipCache) {
      const cached = this.#searchCache.get(query)
      if (cached) {
        return { results: cached, cached: true }
      }
    }

    const stdout = await this.#run(
      [
        '--flat-playlist',
        '--dump-single-json',
        '--no-warnings',
        '--playlist-end',
        String(SEARCH_LIMIT),
        `ytsearch${SEARCH_LIMIT}:${query}`,
      ],
      SEARCH_TIMEOUT_MS
    )

    const payload = this.#parseJson<YtDlpPlaylistJson>(stdout, 'search')
    const results = (payload.entries ?? [])
      .filter((entry) => entry.id && entry.title)
      .map((entry) => this.#mapSearchEntry(entry))

    this.#searchCache.set(query, results)
    return { results, cached: false }
  }

  async searchMusic(query: string, options?: { skipCache?: boolean }): Promise<SearchResponse> {
    const cacheKey = `music:${query}`
    if (!options?.skipCache) {
      const cached = this.#searchCache.get(cacheKey)
      if (cached) {
        return { results: cached, cached: true }
      }
    }

    const url = `https://music.youtube.com/search?q=${encodeURIComponent(query)}`
    const stdout = await this.#run(
      [
        '--flat-playlist',
        '--dump-single-json',
        '--no-warnings',
        '--playlist-end',
        String(SEARCH_LIMIT),
        url,
      ],
      SEARCH_TIMEOUT_MS
    )

    const payload = this.#parseJson<YtDlpPlaylistJson>(stdout, 'music search')
    const results = (payload.entries ?? [])
      .filter((entry) => entry.id && entry.title && /^[\w-]{11}$/.test(entry.id))
      .map((entry) => this.#mapSearchEntry(entry))

    this.#searchCache.set(cacheKey, results)
    return { results, cached: false }
  }

  async getVideo(videoId: string): Promise<VideoMetadata> {
    const stdout = await this.#run(
      ['--dump-json', '--no-playlist', '--no-warnings', this.#videoUrl(videoId)],
      METADATA_TIMEOUT_MS
    )

    const video = this.#parseJson<YtDlpVideoJson>(stdout, 'video metadata')
    return this.#mapVideo(video)
  }

  async downloadAudio(videoId: string, cacheDir: string): Promise<string> {
    const outputTemplate = join(cacheDir, `${videoId}.%(ext)s`)

    await this.#run(
      [
        '-f',
        'ba/b',
        '--no-playlist',
        '--no-warnings',
        '--no-part',
        '-o',
        outputTemplate,
        this.#videoUrl(videoId),
      ],
      DOWNLOAD_TIMEOUT_MS
    )

    const cachedPath = await this.#findDownloadedFile(cacheDir, videoId)
    if (!cachedPath) {
      throw new YtDlpError(`Download finished but no audio file found for ${videoId}`)
    }

    return cachedPath
  }

  toSongMetadata(video: VideoMetadata) {
    return {
      invidiousVideoId: video.videoId,
      title: video.title,
      artist: video.artist,
      duration: video.duration,
      thumbnailUrl: video.thumbnailUrl,
    }
  }

  async #resolveVideoSearch(query: string, videoId: string): Promise<SearchResponse> {
    const cached = this.#searchCache.get(query)
    if (cached) {
      return { results: cached, cached: true }
    }

    const video = await this.getVideo(videoId)
    const results = [this.#toSearchResult(video)]
    this.#searchCache.set(query, results)
    return { results, cached: false }
  }

  #toSearchResult(video: VideoMetadata): SearchResult {
    return {
      videoId: video.videoId,
      title: video.title,
      artist: video.artist,
      duration: video.duration,
      thumbnailUrl: video.thumbnailUrl,
    }
  }

  #mapSearchEntry(entry: YtDlpFlatEntry): SearchResult {
    return {
      videoId: entry.id!,
      title: entry.title!,
      artist: entry.uploader ?? entry.channel ?? 'Unknown artist',
      duration: entry.duration ?? 0,
      thumbnailUrl: this.#pickThumbnail(entry.thumbnails, entry.thumbnail),
    }
  }

  #mapVideo(video: YtDlpVideoJson): VideoMetadata {
    if (!video.id || !video.title) {
      throw new YtDlpError('yt-dlp returned incomplete video metadata')
    }

    return {
      videoId: video.id,
      title: video.title,
      artist: video.uploader ?? video.channel ?? 'Unknown artist',
      duration: video.duration ?? 0,
      thumbnailUrl: this.#pickThumbnail(video.thumbnails, video.thumbnail),
    }
  }

  #pickThumbnail(thumbnails: YtDlpThumbnail[] | undefined, fallback?: string) {
    if (thumbnails?.length) {
      const sorted = [...thumbnails].sort((a, b) => (b.width ?? 0) - (a.width ?? 0))
      return sorted[0]?.url ?? null
    }

    return fallback ?? null
  }

  #videoUrl(videoId: string) {
    return `https://www.youtube.com/watch?v=${videoId}`
  }

  async #findDownloadedFile(cacheDir: string, videoId: string) {
    const files = await readdir(cacheDir)
    const match = files.find((file) => file.startsWith(`${videoId}.`))
    return match ? join(cacheDir, match) : null
  }

  #parseJson<T>(stdout: string, label: string): T {
    try {
      return JSON.parse(stdout) as T
    } catch {
      throw new YtDlpError(`Failed to parse yt-dlp ${label} output`)
    }
  }

  #run(args: string[], timeoutMs: number) {
    const bin = env.get('YT_DLP_PATH') ?? 'yt-dlp'

    return new Promise<string>((resolve, reject) => {
      const child = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] })
      let stdout = ''
      let stderr = ''

      const timer = setTimeout(() => {
        child.kill('SIGTERM')
        reject(new YtDlpError(`yt-dlp timed out after ${timeoutMs}ms`, stderr))
      }, timeoutMs)

      child.stdout.on('data', (chunk: Buffer) => {
        stdout += chunk.toString()
      })

      child.stderr.on('data', (chunk: Buffer) => {
        stderr += chunk.toString()
      })

      child.on('error', (error) => {
        clearTimeout(timer)
        if ('code' in error && error.code === 'ENOENT') {
          reject(
            new YtDlpError(
              'yt-dlp not found. Install it and ensure it is on PATH, or set YT_DLP_PATH.',
              stderr
            )
          )
          return
        }

        reject(new YtDlpError(error.message, stderr))
      })

      child.on('close', (code) => {
        clearTimeout(timer)

        if (code === 0) {
          resolve(stdout)
          return
        }

        const message = stderr.trim() || `yt-dlp exited with code ${code}`
        reject(new YtDlpError(message, stderr))
      })
    })
  }
}
