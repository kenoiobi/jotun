import type { HttpContext } from '@adonisjs/core/http'
import Playlist from '#models/playlist'
import PlaylistSong from '#models/playlist_song'
import Song from '#models/song'
import SongService from '#services/song_service'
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

export default class PlaylistsController {
  #songs = new SongService()

  async index({ response }: HttpContext) {
    const playlists = await Playlist.query().orderBy('created_at', 'desc')
    return response.ok({
      playlists: playlists.map((playlist) => ({
        id: playlist.id,
        name: playlist.name,
        createdAt: playlist.createdAt.toISO(),
      })),
    })
  }

  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createPlaylistValidator)
    const playlist = await Playlist.create({ name: payload.name })
    return response.created({
      playlist: {
        id: playlist.id,
        name: playlist.name,
        createdAt: playlist.createdAt.toISO(),
      },
    })
  }

  async show({ params, response }: HttpContext) {
    const playlist = await Playlist.query()
      .where('id', params.id)
      .preload('songs', (query) => {
        query.pivotColumns(['position']).orderBy('playlist_songs.position', 'asc')
      })
      .first()

    if (!playlist) {
      return response.notFound({ error: 'Playlist not found' })
    }

    return response.ok({
      playlist: {
        id: playlist.id,
        name: playlist.name,
        createdAt: playlist.createdAt.toISO(),
        songs: playlist.songs.map((song) => song.serializeForClient()),
      },
    })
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
      playlist: {
        id: playlist.id,
        name: playlist.name,
        createdAt: playlist.createdAt.toISO(),
      },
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
}
