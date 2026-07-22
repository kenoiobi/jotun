import { BaseModel, column, hasMany, manyToMany } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { HasMany, ManyToMany } from '@adonisjs/lucid/types/relations'
import EqProfile, { type EqTier } from '#models/eq_profile'
import PlaylistSong from '#models/playlist_song'
import Playlist from '#models/playlist'

export default class Song extends BaseModel {
  static readonly DEFAULT_VOLUME = 0.5

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare invidiousVideoId: string

  @column()
  declare title: string

  @column()
  declare artist: string

  @column()
  declare duration: number

  @column()
  declare thumbnailUrl: string | null

  @column()
  declare cachedPath: string | null

  @column.dateTime()
  declare cachedAt: DateTime | null

  @column()
  declare preferredEqTier: EqTier | null

  @column()
  declare volume: number | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @hasMany(() => EqProfile)
  declare eqProfiles: HasMany<typeof EqProfile>

  @hasMany(() => PlaylistSong)
  declare playlistSongs: HasMany<typeof PlaylistSong>

  @manyToMany(() => Playlist, {
    pivotTable: 'playlist_songs',
    pivotForeignKey: 'song_id',
    pivotRelatedForeignKey: 'playlist_id',
    pivotColumns: ['position'],
  })
  declare playlists: ManyToMany<typeof Playlist>

  get isCached() {
    return Boolean(this.cachedPath)
  }

  serializeForClient() {
    return {
      id: this.id,
      videoId: this.invidiousVideoId,
      title: this.title,
      artist: this.artist,
      duration: this.duration,
      thumbnailUrl: this.thumbnailUrl,
      cached: this.isCached,
      preferredEqTier: this.preferredEqTier,
      volume: this.volume ?? Song.DEFAULT_VOLUME,
    }
  }
}
