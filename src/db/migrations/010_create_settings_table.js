// src/db/migrations/010_create_settings_table.js
exports.up = function(knex) {
  return knex.schema.createTable('settings', (table) => {
    table.string('key', 100).primary(); // Ключ настройки (например, 'site_phone')
    table.text('value'); // Значение (может быть строкой, JSON, числом)
    table.string('type', 20).defaultTo('string'); // Тип: 'string', 'json', 'boolean', 'number'
    table.string('group', 50).defaultTo('general'); // Группа для удобства фильтрации
    table.text('description'); // Описание настройки (для админки)
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индекс по группе для быстрой выборки
    table.index('group', 'idx_settings_group');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('settings');
};