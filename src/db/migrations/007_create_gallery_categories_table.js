// src/db/migrations/007_create_gallery_categories_table.js
exports.up = function(knex) {
  return knex.schema.createTable('gallery_categories', (table) => {
    table.increments('id').primary();
    table.string('name', 100).notNullable();
    table.string('slug', 100).notNullable().unique();
    table.text('description');
    table.string('icon', 50); // Эмодзи или название иконки
    table.boolean('is_active').notNullable().defaultTo(true);
    table.integer('sort_order').notNullable().defaultTo(0);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    table.index('slug', 'idx_gallery_categories_slug');
    table.index('is_active', 'idx_gallery_categories_is_active');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('gallery_categories');
};