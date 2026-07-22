import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'songs'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table.string('invidious_video_id', 20).notNullable().unique()
      table.string('title').notNullable()
      table.string('artist').notNullable()
      table.integer('duration').notNullable().defaultTo(0)
      table.string('thumbnail_url').nullable()
      table.string('cached_path').nullable()
      table.timestamp('cached_at').nullable()
      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
