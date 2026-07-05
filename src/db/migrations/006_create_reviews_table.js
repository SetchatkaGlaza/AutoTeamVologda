// src/db/migrations/006_create_reviews_table.js
exports.up = function(knex) {
  return knex.schema.createTable('reviews', (table) => {
    // Основные поля
    table.increments('id').primary();
    
    // Данные клиента
    table.string('customer_name', 100).notNullable();
    table.string('email', 100); // Опционально, для связи
    table.string('phone', 20); // Опционально
    
    // Контент отзыва
    table.integer('rating').notNullable(); // Оценка от 1 до 5
    table.text('text').notNullable(); // Текст отзыва
    table.string('service_type', 50); // Тип услуги (опционально)
    
    // Модерация
    table.boolean('is_published').notNullable().defaultTo(false); // Опубликовано ли
    table.string('moderation_status', 20).defaultTo('pending');
    // Статусы: 'pending', 'approved', 'rejected'
    
    table.text('admin_response'); // Ответ администратора на отзыв
    table.timestamp('moderated_at'); // Дата модерации
    table.integer('moderated_by').unsigned()
      .references('id').inTable('users')
      .onDelete('SET NULL');
    
    // Аналитика
    table.boolean('is_verified').defaultTo(false); // Проверен ли отзыв (реальный клиент)
    table.integer('helpful_count').defaultTo(0); // Счетчик "Полезно"
    
    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индексы для производительности
    table.index('is_published', 'idx_reviews_is_published');
    table.index('rating', 'idx_reviews_rating');
    table.index('moderation_status', 'idx_reviews_moderation_status');
    table.index('created_at', 'idx_reviews_created_at');
    table.index(['is_published', 'created_at'], 'idx_reviews_published_created'); // Составной для главной
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('reviews');
};