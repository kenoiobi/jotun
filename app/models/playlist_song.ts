import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Playlist from '#models/playlist'
import Song from '#models/song'

export default class PlaylistSong extends BaseModel {
  static table = 'playlist_songs'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare playlistId: number

  @column()
  declare songId: number

  @column()
  declare position: number

  @column({ columnName: 'spotify_track_id' })
  declare spotifyTrackId: string | null

  @column({ columnName: 'spotify_title' })
  declare spotifyTitle: string | null

  @column({ columnName: 'spotify_artist' })
  declare spotifyArtist: string | null

  @belongsTo(() => Playlist)
  declare playlist: BelongsTo<typeof Playlist>

  @belongsTo(() => Song)
  declare song: BelongsTo<typeof Song>
}
