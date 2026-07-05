// src/db/migrations/003_create_services_table.js
exports.up = function(knex) {
  return knex.schema.createTable('services', (table) => {
    // Основные поля
    table.increments('id').primary();
    table.string('title', 255).notNullable();
    table.string('slug', 255).notNullable().unique(); // ЧПУ URL
    table.text('short_description'); // Лид-текст
    table.text('full_description'); // Основной контент (HTML)
    
    // SEO поля
    table.string('seo_title', 255);
    table.string('seo_description', 255);
    
    // Поля для интерактивного конфигуратора на главной
    table.string('configurator_label', 100); // Например, "Капот"
    table.integer('configurator_price'); // Например, 8000
    
    // Статус и сортировка
    table.boolean('is_active').notNullable().defaultTo(true); // Soft delete
    table.integer('sort_order').notNullable().defaultTo(0);
    
    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индексы для производительности
    table.index('slug', 'idx_services_slug'); // Уникальный индекс уже есть через .unique()
    table.index('is_active', 'idx_services_is_active');
    table.index('sort_order', 'idx_services_sort_order');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('services');
};