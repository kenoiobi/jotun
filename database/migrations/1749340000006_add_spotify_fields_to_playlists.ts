import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('playlists', (table) => {
      table.string('spotify_playlist_id', 64).nullable()
      table.string('spotify_snapshot_id', 64).nullable()
    })

    this.schema.alterTable('playlist_songs', (table) => {
      table.string('spotify_track_id', 64).nullable()
    })
  }

  async down() {
    this.schema.alterTable('playlist_songs', (table) => {
      table.dropColumn('spotify_track_id')
    })

    this.schema.alterTable('playlists', (table) => {
      table.dropColumn('spotify_snapshot_id')
      table.dropColumn('spotify_playlist_id')
    })
  }
}
