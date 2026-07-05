// src/db/migrations/011_create_pages_table.js
exports.up = function(knex) {
  return knex.schema.createTable('pages', (table) => {
    table.increments('id').primary();
    table.string('slug', 100).notNullable().unique(); // ЧПУ URL (например, 'privacy-policy')
    table.string('title', 255).notNullable();
    table.text('content').notNullable(); // HTML-контент страницы
    table.string('seo_title', 255);
    table.string('seo_description', 255);
    table.boolean('is_published').notNullable().defaultTo(true);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индексы
    table.index('slug', 'idx_pages_slug');
    table.index('is_published', 'idx_pages_is_published');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('pages');
};