import type { HttpContext } from '@adonisjs/core/http'
import SpotifyImportService from '#services/spotify_import_service'
import SpotifyService from '#services/spotify_service'
import env from '#start/env'
import vine from '@vinejs/vine'

const importPlaylistValidator = vine.compile(
  vine.object({
    selections: vine
      .array(
        vine.object({
          spotifyId: vine.string().trim().minLength(1),
          videoId: vine.string().trim().minLength(6).maxLength(20),
        })
      )
      .minLength(1),
  })
)

const SPOTIFY_SCOPES = ['playlist-read-private', 'playlist-read-collaborative'] as const

export default class SpotifyController {
  #spotify = new SpotifyService()
  #import = new SpotifyImportService()

  async status({ response }: HttpContext) {
    return response.ok(await this.#spotify.status())
  }

  async login({ ally, request, session, response }: HttpContext) {
    if (!env.get('SPOTIFY_CLIENT_ID') || !env.get('SPOTIFY_CLIENT_SECRET')) {
      return response.badRequest({
        error: 'Spotify OAuth is not configured. Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET.',
      })
    }

    const returnTo = this.#sanitizeReturnTo(
      request.input('returnTo', env.get('SPOTIFY_WEB_APP_URL') ?? 'http://127.0.0.1:3000')
    )

    session.put('spotify.returnTo', returnTo)
    session.put('redirect.previousUrl', returnTo)

    return ally.use('spotify').redirect((authRequest) => {
      authRequest.scopes([...SPOTIFY_SCOPES])
    })
  }

  async callback({ ally, session, response }: HttpContext) {
    const returnTo = this.#sanitizeReturnTo(
      session.get('spotify.returnTo', env.get('SPOTIFY_WEB_APP_URL') ?? 'http://127.0.0.1:3000')
    )

    const spotify = ally.use('spotify')

    if (spotify.accessDenied()) {
      return response.redirect(this.#appRedirect(returnTo, { spotify_error: 'access_denied' }))
    }

    if (spotify.stateMisMatch()) {
      return response.redirect(this.#appRedirect(returnTo, { spotify_error: 'state_mismatch' }))
    }

    if (spotify.hasError()) {
      return response.redirect(
        this.#appRedirect(returnTo, { spotify_error: String(spotify.getError() ?? 'oauth_error') })
      )
    }

    try {
      const user = await spotify.user()
      const refreshToken = user.token.refreshToken

      if (!refreshToken) {
        const existing = await this.#spotify.status()
        if (existing.connected) {
          return response.redirect(this.#appRedirect(returnTo, { spotify: 'connected' }))
        }

        return response.redirect(
          this.#appRedirect(returnTo, { spotify_error: 'missing_refresh_token' })
        )
      }

      await this.#spotify.saveOAuthTokens({
        refreshToken,
        spotifyUserId: user.id,
        displayName: user.name,
      })

      return response.redirect(this.#appRedirect(returnTo, { spotify: 'connected' }))
    } catch (error) {
      const message = error instanceof Error ? error.message : 'oauth_failed'
      return response.redirect(this.#appRedirect(returnTo, { spotify_error: message }))
    }
  }

  async disconnect({ response }: HttpContext) {
    await this.#spotify.disconnect()
    return response.noContent()
  }

  async playlists({ response }: HttpContext) {
    const playlists = await this.#spotify.listPlaylists()
    return response.ok({ playlists })
  }

  async previewPlaylist({ params, response }: HttpContext) {
    const preview = await this.#import.previewPlaylist(params.playlistId)
    return response.ok(preview)
  }

  async importPlaylist({ params, request, response }: HttpContext) {
    const { selections } = await request.validateUsing(importPlaylistValidator)
    const result = await this.#import.importPlaylist(params.playlistId, selections)
    return response.created(result)
  }

  #sanitizeReturnTo(value: string) {
    const fallback = env.get('SPOTIFY_WEB_APP_URL') ?? 'http://127.0.0.1:3000'

    try {
      const url = new URL(value)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return fallback
      }
      return url.origin
    } catch {
      return fallback
    }
  }

  #appRedirect(returnTo: string, params: Record<string, string>) {
    const url = new URL(returnTo)
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value)
    }
    return url.toString()
  }
}
