// src/db/migrations/012_create_admin_logs_table.js
exports.up = function(knex) {
  return knex.schema.createTable('admin_logs', (table) => {
    table.increments('id').primary();
    
    // Кто выполнил действие
    table.integer('user_id').unsigned()
      .references('id').inTable('users')
      .onDelete('SET NULL');
    
    // Что сделал
    table.string('action', 100).notNullable(); // 'booking_status_changed', 'gallery_created'
    table.string('target_type', 50); // 'booking', 'gallery', 'service', 'review'
    table.integer('target_id'); // ID измененной записи
    
    // Контекст
    table.text('details'); // JSON с деталями (что было до/после)
    table.specificType('ip_address', 'INET');
    table.text('user_agent');
    
    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now());
    
    // Индексы для быстрого поиска
    table.index('user_id', 'idx_admin_logs_user_id');
    table.index('action', 'idx_admin_logs_action');
    table.index('target_type', 'idx_admin_logs_target_type');
    table.index('created_at', 'idx_admin_logs_created_at');
    table.index(['user_id', 'created_at'], 'idx_admin_logs_user_created');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('admin_logs');
};