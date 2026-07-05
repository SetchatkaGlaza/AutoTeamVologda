// src/db/migrations/009_create_gallery_images_table.js
exports.up = function(knex) {
  return knex.schema.createTable('gallery_images', (table) => {
    table.increments('id').primary();
    
    table.integer('gallery_id').unsigned().notNullable()
      .references('id').inTable('gallery')
      .onDelete('CASCADE')
      .onUpdate('CASCADE');
    
    // Тип изображения: 'before' или 'after'
    table.string('image_type', 10).notNullable(); // 'before' | 'after'
    
    // Пути к файлам (будут заполнены после загрузки)
    table.string('file_path', 500).notNullable(); // Путь к оригиналу
    table.string('file_path_webp', 500); // Путь к WebP версии
    table.string('file_path_thumb', 500); // Путь к миниатюре
    table.string('file_path_watermarked', 500); // Путь к версии с вотермарком
    
    // Метаданные изображения
    table.integer('width');
    table.integer('height');
    table.integer('file_size'); // Размер в байтах
    table.string('mime_type', 50); // image/jpeg, image/png, image/webp
    
    // Сортировка (для множественных изображений до/после)
    table.integer('sort_order').notNullable().defaultTo(0);
    
    // Alt текст для SEO
    table.string('alt_text', 255);
    
    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индексы
    table.index('gallery_id', 'idx_gallery_images_gallery_id');
    table.index('image_type', 'idx_gallery_images_type');
    table.index(['gallery_id', 'image_type'], 'idx_gallery_images_gallery_type');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('gallery_images');
};