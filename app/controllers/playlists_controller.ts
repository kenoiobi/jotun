import type { HttpContext } from '@adonisjs/core/http'
import Playlist from '#models/playlist'
import PlaylistSong from '#models/playlist_song'
import Song from '#models/song'
import SongService from '#services/song_service'
import SpotifyImportService from '#services/spotify_import_service'
import { serializePlaylistSong, serializePlaylistSummary } from '#utils/playlist_serializer'
import vine from '@vinejs/vine'

const createPlaylistValidator = vine.compile(
  vine.object({
    name: vine.string().trim().minLength(1).maxLength(120),
  })
)

const updatePlaylistValidator = vine.compile(
  vine.object({
    name: vine.string().trim().minLength(1).maxLength(120),
  })
)

const addSongValidator = vine.compile(
  vine.object({
    videoId: vine.string().trim().minLength(6).maxLength(20),
  })
)

const replaceSongValidator = vine.compile(
  vine.object({
    newVideoId: vine.string().trim().minLength(6).maxLength(20),
  })
)

const linkSpotifyValidator = vine.compile(
  vine.object({
    spotifyPlaylistId: vine.string().trim().minLength(1).maxLength(64),
  })
)

export default class PlaylistsController {
  #songs = new SongService()
  #spotifyImport = new SpotifyImportService()

  async index({ response }: HttpContext) {
    const playlists = await Playlist.query().orderBy('created_at', 'desc')
    return response.ok({
      playlists: playlists.map((playlist) => serializePlaylistSummary(playlist)),
    })
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createPlaylistValidator)
    const playlist = await Playlist.create({ name: payload.name })
    return response.created({
      playlist: serializePlaylistSummary(playlist),
    })
  }

  async show({ params, response }: HttpContext) {
    const playlist = await Playlist.query()
      .where('id', params.id)
      .preload('songs', (query) => {
        query
          .pivotColumns(['position', 'spotify_track_id', 'spotify_title', 'spotify_artist'])
          .orderBy('playlist_songs.position', 'asc')
      })
      .first()

    if (!playlist) {
      return response.notFound({ error: 'Playlist not found' })
    }

    return response.ok({
      playlist: {
        ...serializePlaylistSummary(playlist),
        songs: playlist.songs.map((song) => serializePlaylistSong(song)),
      },
    })
  }

  async syncSpotify({ params, response }: HttpContext) {
    const result = await this.#spotifyImport.syncLocalPlaylist(Number(params.id))
    return response.ok(result)
  }

  async linkSpotify({ params, request, response }: HttpContext) {
    const playlist = await Playlist.find(params.id)
    if (!playlist) {
      return response.notFound({ error: 'Playlist not found' })
    }

    const { spotifyPlaylistId } = await request.validateUsing(linkSpotifyValidator)
    const result = await this.#spotifyImport.linkLocalPlaylist(playlist.id, spotifyPlaylistId)
    return response.ok(result)
  }

  async update({ params, request, response }: HttpContext) {
    const playlist = await Playlist.find(params.id)
    if (!playlist) {
      return response.notFound({ error: 'Playlist not found' })
    }

    const payload = await request.validateUsing(updatePlaylistValidator)
    playlist.name = payload.name
    await playlist.save()

    return response.ok({
      playlist: serializePlaylistSummary(playlist),
    })
  }

  async destroy({ params, response }: HttpContext) {
    const playlist = await Playlist.find(params.id)
    if (!playlist) {
      return response.notFound({ error: 'Playlist not found' })
    }

    await playlist.delete()
    return response.noContent()
  }

  async addSong({ params, request, response }: HttpContext) {
    const playlist = await Playlist.find(params.id)
    if (!playlist) {
      return response.notFound({ error: 'Playlist not found' })
    }

    const payload = await request.validateUsing(addSongValidator)
    const song = await this.#songs.findOrCreate(payload.videoId)

    const existing = await playlist.related('songs').query().where('songs.id', song.id).first()
    if (existing) {
      return response.ok({ song: song.serializeForClient() })
    }

    const count = await PlaylistSong.query().where('playlist_id', playlist.id).count('* as total')
    const position = Number(count[0].$extras.total)

    await playlist.related('songs').attach({
      [song.id]: { position },
    })

    return response.created({ song: song.serializeForClient() })
  }

  async removeSong({ params, response }: HttpContext) {
    const playlist = await Playlist.find(params.id)
    if (!playlist) {
      return response.notFound({ error: 'Playlist not found' })
    }

    const song = await Song.findBy('invidiousVideoId', params.videoId)
    if (!song) {
      return response.notFound({ error: 'Song not found' })
    }

    await playlist.related('songs').detach([song.id])
    return response.noContent()
  }

  async replaceSong({ params, request, response }: HttpContext) {
    const playlist = await Playlist.find(params.id)
    if (!playlist) {
      return response.notFound({ error: 'Playlist not found' })
    }

    const oldSong = await Song.findBy('invidiousVideoId', params.videoId)
    if (!oldSong) {
      return response.notFound({ error: 'Song not found in playlist' })
    }

    const pivot = await PlaylistSong.query()
      .where('playlist_id', playlist.id)
      .where('song_id', oldSong.id)
      .first()

    if (!pivot) {
      return response.notFound({ error: 'Song not found in playlist' })
    }

    const { newVideoId } = await request.validateUsing(replaceSongValidator)
    if (newVideoId === params.videoId) {
      return response.badRequest({ error: 'New track is the same as the current one' })
    }

    const newSong = await this.#songs.findOrCreate(newVideoId)
    const duplicate = await playlist
      .related('songs')
      .query()
      .where('songs.id', newSong.id)
      .whereNot('songs.id', oldSong.id)
      .first()

    if (duplicate) {
      return response.conflict({ error: 'That track is already in this playlist' })
    }

    const position = pivot.position
    const { spotifyTrackId, spotifyTitle, spotifyArtist } = pivot
    await playlist.related('songs').detach([oldSong.id])
    await playlist.related('songs').attach({
      [newSong.id]: {
        position,
        spotify_track_id: spotifyTrackId,
        spotify_title: spotifyTitle,
        spotify_artist: spotifyArtist,
      },
    })

    return response.ok({ song: newSong.serializeForClient() })
  }

  async refreshSpotifyMetadata({ params, response }: HttpContext) {
    try {
      const result = await this.#spotifyImport.refreshPlaylistSongSpotifyMetadata(
        Number(params.id),
        params.videoId
      )
      return response.ok(result)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to refresh Spotify metadata'
      return response.badRequest({ error: message })
    }
  }
}
