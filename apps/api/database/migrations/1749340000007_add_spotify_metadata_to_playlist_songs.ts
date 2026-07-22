import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'playlist_songs'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('spotify_title', 300).nullable()
      table.string('spotify_artist', 300).nullable()
    })
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('spotify_title')
      table.dropColumn('spotify_artist')
    })
  }
}
