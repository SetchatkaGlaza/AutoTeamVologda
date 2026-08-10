/**
 * Миграция: Создание таблиц для галереи
 */

exports.up = function(knex) {
  return knex.schema
    // Создаем таблицу категорий галереи (если нужна)
    .createTable('gallery_categories', (table) => {
      table.increments('id').primary();
      table.string('name', 100).notNullable();
      table.string('slug', 100).notNullable().unique();
      table.integer('sort_order').defaultTo(0);
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    // Создаем основную таблицу галереи
    .createTable('gallery', (table) => {
      table.increments('id').primary();
      table.string('title', 255).notNullable();
      table.string('slug', 255).notNullable().unique();
      table.text('description');
      table.integer('service_id').unsigned().references('id').inTable('services').onDelete('SET NULL');
      table.integer('category_id').unsigned().references('id').inTable('gallery_categories').onDelete('SET NULL');
      table.integer('duration_days');
      table.boolean('is_published').defaultTo(true);
      table.integer('sort_order').defaultTo(0);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      table.timestamp('updated_at').defaultTo(knex.fn.now());
      
      table.index(['service_id', 'is_published', 'created_at'], 'idx_gallery_filter');
      table.index('category_id', 'idx_gallery_category');
      table.index('slug', 'idx_gallery_slug');
    })
    // Создаем таблицу изображений
    .createTable('gallery_images', (table) => {
      table.increments('id').primary();
      table.integer('gallery_id').unsigned().references('id').inTable('gallery').onDelete('CASCADE');
      table.string('image_url', 500).notNullable();
      table.string('image_type', 20).notNullable(); // 'before', 'after', 'single'
      table.string('alt_text', 255);
      table.integer('sort_order').defaultTo(0);
      table.timestamp('created_at').defaultTo(knex.fn.now());
      
      table.index('gallery_id', 'idx_gallery_images_gallery_id');
    });
};

exports.down = function(knex) {
  return knex.schema
    .dropTableIfExists('gallery_images')
    .dropTableIfExists('gallery')
    .dropTableIfExists('gallery_categories');
};