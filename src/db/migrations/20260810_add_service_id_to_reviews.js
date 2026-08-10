exports.up = function(knex) {
  return knex.schema.alterTable('reviews', (table) => {
    // Добавляем поле service_id для связи с услугами
    table.integer('service_id').unsigned().references('id').inTable('services').onDelete('SET NULL');
    
    // Добавляем индекс только для service_id
    table.index('service_id', 'idx_reviews_service_id');
    
    // Индекс idx_reviews_published_created уже существует в БД - пропускаем его создание
  });
};

exports.down = function(knex) {
  return knex.schema.alterTable('reviews', (table) => {
    table.dropIndex('service_id', 'idx_reviews_service_id');
    table.dropColumn('service_id');
  });
};