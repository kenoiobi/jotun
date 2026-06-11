import { BaseModel, column, manyToMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { ManyToMany } from '@adonisjs/lucid/types/relations'
import Song from '#models/song'

export default class Playlist extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare name: string

  @column()
  declare spotifyPlaylistId: string | null

  @column()
  declare spotifySnapshotId: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @manyToMany(() => Song, {
    pivotTable: 'playlist_songs',
    pivotForeignKey: 'playlist_id',
    pivotRelatedForeignKey: 'song_id',
    pivotColumns: ['position', 'spotify_track_id', 'spotify_title', 'spotify_artist'],
  })
  declare songs: ManyToMany<typeof Song>
}
