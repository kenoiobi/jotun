import SpotifyCredential from '#models/spotify_credential'
import env from '#start/env'

const SPOTIFY_API = 'https://api.spotify.com/v1'
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'

export type SpotifyPlaylistSummary = {
  id: string
  name: string
  trackCount: number
  imageUrl: string | null
}

export type SpotifyPlaylistTrack = {
  spotifyId: string
  title: string
  artist: string
  durationMs: number
  album: string | null
}

type SpotifyTokenResponse = {
  access_token: string
  token_type: string
  expires_in: number
  refresh_token?: string
}

type SpotifyPaging<T> = {
  items: T[]
  total: number
  limit: number
  offset: number
  next: string | null
}

export default class SpotifyService {
  #accessToken: string | null = null
  #accessTokenExpiresAt = 0

  async status() {
    const credential = await this.#loadCredential()
    return {
      connected: Boolean(credential),
      displayName: credential?.displayName ?? null,
      hasClientId: Boolean(env.get('SPOTIFY_CLIENT_ID')),
      hasClientSecret: Boolean(env.get('SPOTIFY_CLIENT_SECRET')),
    }
  }

  async saveOAuthTokens(input: {
    refreshToken: string
    spotifyUserId?: string | null
    displayName?: string | null
  }) {
    const existing = await SpotifyCredential.query().first()
    const credential = existing ?? new SpotifyCredential()

    credential.refreshToken = input.refreshToken.trim()
    credential.spotifyUserId = input.spotifyUserId ?? null
    credential.displayName = input.displayName ?? null
    await credential.save()

    if (!credential.spotifyUserId || !credential.displayName) {
      try {
        const profile = await this.#fetchProfile(await this.#getAccessToken(credential.refreshToken))
        credential.spotifyUserId = profile.id
        credential.displayName = profile.display_name ?? null
        await credential.save()
      } catch {
        // profile can be filled on next API call
      }
    }

    return this.status()
  }

  async disconnect() {
    await SpotifyCredential.query().delete()
    this.#accessToken = null
    this.#accessTokenExpiresAt = 0
  }

  async listPlaylists(): Promise<SpotifyPlaylistSummary[]> {
    const token = await this.#requireAccessToken()
    const playlists: SpotifyPlaylistSummary[] = []
    let url: string | null = `${SPOTIFY_API}/me/playlists?limit=50`

    while (url) {
      const page: SpotifyPaging<Record<string, unknown>> = await this.#spotifyGet(url, token)
      for (const item of page.items) {
        playlists.push(this.#mapPlaylistSummary(item))
      }
      url = page.next
    }

    return playlists
  }

  async getPlaylistTrackCount(playlistId: string) {
    const token = await this.#requireAccessToken()
    const page = await this.#spotifyGet<SpotifyPaging<unknown>>(
      `${SPOTIFY_API}/playlists/${encodeURIComponent(playlistId)}/items?limit=1&additional_types=track`,
      token
    )

    return page.total ?? 0
  }

  async getPlaylistInfo(playlistId: string) {
    const token = await this.#requireAccessToken()
    const playlist = await this.#spotifyGet<{
      name?: string
      snapshot_id?: string
      tracks?: { total?: number }
    }>(`${SPOTIFY_API}/playlists/${encodeURIComponent(playlistId)}`, token)

    let trackCount = playlist.tracks?.total ?? 0
    if (trackCount === 0) {
      trackCount = await this.getPlaylistTrackCount(playlistId)
    }

    return {
      name: playlist.name ?? 'Spotify playlist',
      snapshotId: playlist.snapshot_id ?? null,
      trackCount,
    }
  }

  async getPlaylistName(playlistId: string) {
    const info = await this.getPlaylistInfo(playlistId)
    return info.name
  }

  async getTrack(spotifyTrackId: string): Promise<SpotifyPlaylistTrack> {
    const token = await this.#requireAccessToken()
    const item = await this.#spotifyGet<Record<string, unknown>>(
      `${SPOTIFY_API}/tracks/${encodeURIComponent(spotifyTrackId)}`,
      token
    )

    const artists = item.artists as Array<{ name?: string }> | undefined
    const album = item.album as { name?: string } | undefined
    const artist = artists?.map((entry) => entry.name).filter(Boolean).join(', ') ?? 'Unknown artist'

    return {
      spotifyId: String(item.id ?? spotifyTrackId),
      title: String(item.name ?? 'Unknown track'),
      artist,
      durationMs: typeof item.duration_ms === 'number' ? item.duration_ms : 0,
      album: album?.name ?? null,
    }
  }

  async listPlaylistTracks(playlistId: string): Promise<SpotifyPlaylistTrack[]> {
    const token = await this.#requireAccessToken()
    const tracks: SpotifyPlaylistTrack[] = []
    let url: string | null =
      `${SPOTIFY_API}/playlists/${encodeURIComponent(playlistId)}/items?limit=50&additional_types=track`

    while (url) {
      const page: SpotifyPaging<Record<string, unknown>> = await this.#spotifyGet(url, token)
      for (const row of page.items) {
        const mapped = this.#mapPlaylistTrack(row)
        if (mapped) tracks.push(mapped)
      }
      url = page.next
    }

    return tracks
  }

  async #requireAccessToken() {
    const credential = await this.#loadCredential()
    if (!credential) {
      throw new Error('Spotify is not connected. Add a refresh token in settings.')
    }

    return this.#getAccessToken(credential.refreshToken)
  }

  async #getAccessToken(refreshToken: string) {
    if (this.#accessToken && Date.now() < this.#accessTokenExpiresAt - 30_000) {
      return this.#accessToken
    }

    const clientId = env.get('SPOTIFY_CLIENT_ID')
    if (!clientId) {
      throw new Error('SPOTIFY_CLIENT_ID is not configured on the server')
    }

    const clientSecret = env.get('SPOTIFY_CLIENT_SECRET')
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    })

    const headers: Record<string, string> = {
      'Content-Type': 'application/x-www-form-urlencoded',
    }

    if (clientSecret) {
      headers.Authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
    } else {
      body.set('client_id', clientId)
    }

    const response = await fetch(SPOTIFY_TOKEN_URL, {
      method: 'POST',
      headers,
      body,
    })

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>
      throw new Error(String(payload.error_description ?? payload.error ?? 'Spotify token refresh failed'))
    }

    const payload = (await response.json()) as SpotifyTokenResponse
    this.#accessToken = payload.access_token
    this.#accessTokenExpiresAt = Date.now() + payload.expires_in * 1000

    if (payload.refresh_token) {
      const credential = await SpotifyCredential.query().first()
      if (credential) {
        credential.refreshToken = payload.refresh_token
        await credential.save()
      }
    }

    return payload.access_token
  }

  async #loadCredential() {
    const stored = await SpotifyCredential.query().first()
    if (stored) return stored

    const envToken = env.get('SPOTIFY_REFRESH_TOKEN')
    if (!envToken) return null

    return SpotifyCredential.create({ refreshToken: envToken })
  }

  async #fetchProfile(token: string) {
    return this.#spotifyGet<{ id: string; display_name: string | null }>(`${SPOTIFY_API}/me`, token)
  }

  async #spotifyGet<T>(url: string, token: string) {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>
      const error = payload.error
      const message =
        typeof error === 'object' && error && 'message' in error
          ? String((error as { message?: string }).message)
          : String(error ?? `Spotify API error (${response.status})`)
      throw new Error(message)
    }

    return response.json() as Promise<T>
  }

  #mapPlaylistSummary(item: Record<string, unknown>): SpotifyPlaylistSummary {
    const tracks = item.tracks as { total?: number } | undefined
    const images = item.images as Array<{ url?: string }> | undefined

    return {
      id: String(item.id),
      name: String(item.name ?? 'Untitled playlist'),
      trackCount: tracks?.total ?? 0,
      imageUrl: images?.[0]?.url ?? null,
    }
  }

  #mapPlaylistTrack(row: Record<string, unknown>): SpotifyPlaylistTrack | null {
    const item = (row.item ?? row.track) as Record<string, unknown> | null | undefined
    if (!item || item.type !== 'track' || item.is_local) {
      return null
    }

    const artists = item.artists as Array<{ name?: string }> | undefined
    const album = item.album as { name?: string } | undefined
    const artist = artists?.map((entry) => entry.name).filter(Boolean).join(', ') ?? 'Unknown artist'

    return {
      spotifyId: String(item.id),
      title: String(item.name ?? 'Unknown track'),
      artist,
      durationMs: typeof item.duration_ms === 'number' ? item.duration_ms : 0,
      album: album?.name ?? null,
    }
  }
}
