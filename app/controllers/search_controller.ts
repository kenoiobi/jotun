import type { HttpContext } from '@adonisjs/core/http'
import { ytDlpErrorBody } from '#exceptions/yt_dlp_error'
import TrackMatcherService from '#services/track_matcher_service'
import SpotifyService from '#services/spotify_service'
import YtDlpService from '#services/yt_dlp_service'
import vine from '@vinejs/vine'

const searchValidator = vine.compile(
  vine.object({
    q: vine.string().trim().minLength(1).maxLength(500),
  })
)

const alternativesValidator = vine.compile(
  vine.object({
    artist: vine.string().trim().minLength(1).maxLength(200).optional(),
    title: vine.string().trim().minLength(1).maxLength(300).optional(),
    spotifyTrackId: vine.string().trim().minLength(1).maxLength(64).optional(),
    exclude: vine.string().trim().minLength(6).maxLength(20).optional(),
    refresh: vine.boolean().optional(),
  })
)

export default class SearchController {
  async index({ request, response }: HttpContext) {
    const { q } = await request.validateUsing(searchValidator)
    const ytDlp = new YtDlpService()

    try {
      const { results, cached } = await ytDlp.search(q)
      return response.ok({ results, cached })
    } catch (error) {
      return response.serviceUnavailable(ytDlpErrorBody(error, 'Search unavailable'))
    }
  }

  async alternatives({ request, response }: HttpContext) {
    const payload = await request.validateUsing(alternativesValidator)
    const matcher = new TrackMatcherService()

    let artist = payload.artist?.trim() ?? ''
    let title = payload.title?.trim() ?? ''

    if (payload.spotifyTrackId) {
      try {
        const spotify = new SpotifyService()
        const track = await spotify.getTrack(payload.spotifyTrackId)
        artist = track.artist
        title = track.title
      } catch {
        if (!artist || !title) {
          return response.badRequest({
            error: 'Spotify track lookup failed and no fallback artist/title was provided',
          })
        }
      }
    }

    if (!artist || !title) {
      return response.badRequest({ error: 'artist and title are required' })
    }

    try {
      const result = await matcher.searchAlternatives(artist, title, payload.exclude, {
        refresh: payload.refresh ?? false,
      })
      return response.ok(result)
    } catch (error) {
      return response.serviceUnavailable(ytDlpErrorBody(error, 'Alternative search unavailable'))
    }
  }
}
