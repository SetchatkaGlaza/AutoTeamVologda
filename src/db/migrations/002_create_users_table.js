// src/db/migrations/002_create_users_table.js
exports.up = function(knex) {
  return knex.schema.createTable('users', (table) => {
    // Основные поля
    table.increments('id').primary();
    table.string('email', 255).notNullable().unique();
    table.string('password_hash', 255).notNullable();
    table.string('name', 100).notNullable();
    table.string('role', 20).notNullable().defaultTo('admin');
    
    // Статус и активность
    table.boolean('is_active').notNullable().defaultTo(true);
    table.timestamp('last_login_at');
    table.timestamp('last_login_ip');
    
    // Метаданные
    table.integer('login_attempts').notNullable().defaultTo(0);
    table.timestamp('locked_until');
    
    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индексы
    table.index('email', 'idx_users_email');
    table.index('role', 'idx_users_role');
    table.index('is_active', 'idx_users_is_active');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('users');
};