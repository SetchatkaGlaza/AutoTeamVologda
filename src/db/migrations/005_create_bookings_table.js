// src/db/migrations/005_create_bookings_table.js
exports.up = function(knex) {
  return knex.schema.createTable('bookings', (table) => {
    // Основные поля
    table.increments('id').primary();
    
    // Контактные данные клиента
    table.string('customer_name', 100).notNullable();
    table.string('phone', 20).notNullable();
    table.string('email', 100); // Опционально
    
    // Детали заявки
    table.integer('service_id').unsigned()
      .references('id').inTable('services')
      .onDelete('SET NULL') // Если услугу удалят, заявка сохранится
      .onUpdate('CASCADE');
    table.string('car_model', 100); // Марка и модель авто
    table.date('desired_date'); // Желаемая дата
    table.string('desired_time_slot', 50); // "Утро", "День", "Вечер", "Любое время"
    table.text('comment'); // Комментарий клиента
    
    // CRM-поля
    table.string('status', 20).notNullable().defaultTo('new');
    // Статусы: 'new', 'contacted', 'confirmed', 'completed', 'cancelled'
    
    table.string('source', 50).notNullable().defaultTo('website');
    // Источники: 'website', 'vk', 'phone', 'telegram'
    
    table.text('admin_comment'); // Внутренний комментарий администратора
    
    // Аналитика и безопасность
    table.specificType('ip_address', 'INET'); // IP-адрес клиента
    table.text('user_agent'); // User-Agent браузера
    
    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индексы для производительности
    table.index('status', 'idx_bookings_status');
    table.index('created_at', 'idx_bookings_created_at');
    table.index(['status', 'created_at'], 'idx_bookings_status_created'); // Составной индекс для дашборда
    table.index('service_id', 'idx_bookings_service_id');
    table.index('phone', 'idx_bookings_phone'); // Для поиска по телефону
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('bookings');
};