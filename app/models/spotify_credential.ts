import { BaseModel, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'

export default class SpotifyCredential extends BaseModel {
  static table = 'spotify_credentials'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare refreshToken: string

  @column()
  declare spotifyUserId: string | null

  @column()
  declare displayName: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null
}
