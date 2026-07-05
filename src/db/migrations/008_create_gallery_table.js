// src/db/migrations/008_create_gallery_table.js
exports.up = function(knex) {
  return knex.schema.createTable('gallery', (table) => {
    table.increments('id').primary();
    
    // Основная информация
    table.string('title', 255).notNullable();
    table.text('description');
    table.string('slug', 255).notNullable().unique();
    
    // Связи
    table.integer('category_id').unsigned()
      .references('id').inTable('gallery_categories')
      .onDelete('SET NULL')
      .onUpdate('CASCADE');
    table.integer('service_id').unsigned()
      .references('id').inTable('services')
      .onDelete('SET NULL')
      .onUpdate('CASCADE');
    
    // Метаданные работы
    table.string('car_brand', 100); // Марка авто
    table.string('car_model', 100); // Модель авто
    table.integer('work_duration_days'); // Длительность работы в днях
    table.decimal('work_cost', 10, 2); // Стоимость работы
    
    // SEO
    table.string('seo_title', 255);
    table.string('seo_description', 255);
    
    // Статус и модерация
    table.boolean('is_published').notNullable().defaultTo(false);
    table.boolean('is_featured').notNullable().defaultTo(false); // Избранное (для главной)
    table.integer('views_count').notNullable().defaultTo(0); // Счетчик просмотров
    
    // Timestamps
    table.timestamp('published_at');
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индексы
    table.index('slug', 'idx_gallery_slug');
    table.index('category_id', 'idx_gallery_category_id');
    table.index('service_id', 'idx_gallery_service_id');
    table.index('is_published', 'idx_gallery_is_published');
    table.index('is_featured', 'idx_gallery_is_featured');
    table.index('created_at', 'idx_gallery_created_at');
    table.index(['is_published', 'created_at'], 'idx_gallery_published_created');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('gallery');
};