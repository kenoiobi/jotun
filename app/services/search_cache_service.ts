import type { SearchResult } from '#services/yt_dlp_service'

const SEARCH_CACHE_TTL_MS = 15 * 60 * 1000
const SEARCH_CACHE_MAX = 200

type SearchCacheEntry = {
  results: SearchResult[]
  until: number
}

export default class SearchCacheService {
  static #singleton: SearchCacheService | null = null

  #cache = new Map<string, SearchCacheEntry>()

  static shared() {
    if (!this.#singleton) {
      this.#singleton = new SearchCacheService()
    }
    return this.#singleton
  }

  normalizeKey(query: string) {
    return query.trim().toLowerCase()
  }

  get(query: string): SearchResult[] | null {
    const key = this.normalizeKey(query)
    const entry = this.#cache.get(key)

    if (!entry || entry.until < Date.now()) {
      if (entry) {
        this.#cache.delete(key)
      }
      return null
    }

    this.#cache.delete(key)
    this.#cache.set(key, entry)
    return entry.results
  }

  set(query: string, results: SearchResult[]) {
    const key = this.normalizeKey(query)

    if (this.#cache.size >= SEARCH_CACHE_MAX) {
      const oldest = this.#cache.keys().next().value
      if (oldest) {
        this.#cache.delete(oldest)
      }
    }

    this.#cache.set(key, {
      results,
      until: Date.now() + SEARCH_CACHE_TTL_MS,
    })
  }
}
