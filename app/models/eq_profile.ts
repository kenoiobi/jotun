import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm'
import { DateTime } from 'luxon'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Song from '#models/song'

export type EqTier = 'beginner' | 'advanced'

export type EqBandsPayload = {
  gains: number[]
}

export default class EqProfile extends BaseModel {
  static table = 'eq_profiles'

  @column({ isPrimary: true })
  declare id: number

  @column()
  declare songId: number

  @column()
  declare tier: EqTier

  @column({
    prepare: (value: EqBandsPayload) => JSON.stringify(value),
    consume: (value: string | EqBandsPayload) => {
      if (typeof value === 'string') {
        return JSON.parse(value) as EqBandsPayload
      }
      return value
    },
  })
  declare bandsJson: EqBandsPayload

  @column()
  declare isDefault: boolean

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @belongsTo(() => Song)
  declare song: BelongsTo<typeof Song>

  serializeForClient() {
    return {
      tier: this.tier,
      gains: this.bandsJson.gains,
      isDefault: this.isDefault,
      updatedAt: this.updatedAt.toISO(),
    }
  }
}
