import { normalizeSearchQuery } from '#utils/search_query'
import YtDlpService, { type SearchResult } from '#services/yt_dlp_service'

const VIDEO_ID_PATTERN = /^[\w-]{11}$/
const DURATION_TOLERANCE_SEC = 8

export type SpotifyTrackMatchStatus = 'matched_music' | 'matched_youtube' | 'unmatched'

export type SpotifyTrackMatch = {
  status: SpotifyTrackMatchStatus
  query: string
  source: 'youtube_music' | 'youtube' | null
  match: SearchResult | null
  candidates: SearchResult[]
}

export type TrackMatchResult = {
  match: SearchResult | null
  query: string
}

export default class TrackMatcherService {
  #ytDlp = new YtDlpService()

  async searchAlternatives(
    artist: string,
    title: string,
    excludeVideoId?: string,
    options?: { refresh?: boolean }
  ): Promise<{
    query: string
    source: 'youtube_music' | 'youtube' | null
    candidates: SearchResult[]
  }> {
    const query = normalizeSearchQuery(artist, title)
    const skipCache = options?.refresh ?? false

    const musicResults = await this.#ytDlp.searchMusic(query, { skipCache })
    let candidates = this.#uniqueResults(musicResults.results)
    let source: 'youtube_music' | 'youtube' | null = candidates.length > 0 ? 'youtube_music' : null

    if (candidates.length === 0) {
      const textResults = await this.#ytDlp.search(query, { skipCache })
      candidates = this.#uniqueResults(textResults.results)
      source = candidates.length > 0 ? 'youtube' : null
    }

    if (excludeVideoId) {
      candidates = candidates.filter((candidate) => candidate.videoId !== excludeVideoId)
    }

    return { query, source, candidates }
  }

  async matchSpotifyTrack(
    artist: string,
    title: string,
    durationMs: number
  ): Promise<SpotifyTrackMatch> {
    const query = `${artist} ${title}`.replace(/\s+/g, ' ').trim()
    const targetDurationSec = durationMs > 0 ? Math.round(durationMs / 1000) : null

    const musicResults = await this.#ytDlp.searchMusic(query)
    const musicCandidates = this.#uniqueResults(musicResults.results)

    if (musicCandidates.length > 0) {
      const match = this.#pickBest(musicCandidates, targetDurationSec)
      return {
        status: 'matched_music',
        query,
        source: 'youtube_music',
        match,
        candidates: match ? [match] : [],
      }
    }

    const textResults = await this.#ytDlp.search(query)
    const youtubeCandidates = this.#uniqueResults(textResults.results)

    if (youtubeCandidates.length === 0) {
      return {
        status: 'unmatched',
        query,
        source: null,
        match: null,
        candidates: [],
      }
    }

    return {
      status: 'matched_youtube',
      query,
      source: 'youtube',
      match: null,
      candidates: youtubeCandidates,
    }
  }

  #uniqueResults(results: SearchResult[]) {
    const seen = new Set<string>()
    const unique: SearchResult[] = []

    for (const result of results) {
      if (!VIDEO_ID_PATTERN.test(result.videoId) || seen.has(result.videoId)) {
        continue
      }
      seen.add(result.videoId)
      unique.push(result)
    }

    return unique
  }

  #pickBest(candidates: SearchResult[], targetDurationSec: number | null) {
    if (candidates.length === 0) return null
    if (!targetDurationSec) return candidates[0]

    let best: SearchResult | null = null
    let bestScore = Number.NEGATIVE_INFINITY

    for (const candidate of candidates) {
      const score = this.#scoreCandidate(candidate, targetDurationSec)
      if (score > bestScore) {
        best = candidate
        bestScore = score
      }
    }

    if (!best) return candidates[0]

    const duration = best.duration
    if (duration > 0 && Math.abs(duration - targetDurationSec) > DURATION_TOLERANCE_SEC) {
      return candidates[0]
    }

    return best
  }

  #scoreCandidate(candidate: SearchResult, targetDurationSec: number) {
    let score = 0

    if (candidate.duration > 0) {
      const diff = Math.abs(candidate.duration - targetDurationSec)
      if (diff <= 3) score += 100
      else if (diff <= DURATION_TOLERANCE_SEC) score += 60 - diff * 5
      else score -= diff
    }

    return score
  }
}
