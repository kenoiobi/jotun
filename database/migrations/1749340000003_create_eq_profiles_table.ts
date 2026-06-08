import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'eq_profiles'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table
        .integer('song_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('songs')
        .onDelete('CASCADE')
      table.string('tier', 16).notNullable()
      table.text('bands_json').notNullable()
      table.boolean('is_default').notNullable().defaultTo(true)
      table.timestamp('updated_at').notNullable()
      table.unique(['song_id', 'tier'])
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
