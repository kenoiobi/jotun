import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'playlist_songs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table
        .integer('playlist_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('playlists')
        .onDelete('CASCADE')
      table
        .integer('song_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('songs')
        .onDelete('CASCADE')
      table.integer('position').notNullable().defaultTo(0)
      table.unique(['playlist_id', 'song_id'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
