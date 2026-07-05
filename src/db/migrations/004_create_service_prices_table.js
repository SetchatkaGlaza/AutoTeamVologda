// src/db/migrations/004_create_service_prices_table.js
exports.up = function(knex) {
  return knex.schema.createTable('service_prices', (table) => {
    // Основные поля
    table.increments('id').primary();
    table.integer('service_id').unsigned().notNullable()
      .references('id').inTable('services')
      .onDelete('CASCADE')
      .onUpdate('CASCADE');
    
    table.string('work_name', 255).notNullable(); // Название работы
    table.text('description'); // Описание работы (опционально)
    
    // Ценообразование
    table.integer('price_min').notNullable(); // Минимальная цена в рублях
    table.integer('price_max'); // Максимальная цена (null, если фиксированная)
    table.string('unit', 50).defaultTo('шт'); // Единица измерения (шт, элемент, час, м²)
    table.boolean('is_from_price').defaultTo(false); // true = "от X рублей"
    
    // Статус и сортировка
    table.boolean('is_active').notNullable().defaultTo(true);
    table.integer('sort_order').notNullable().defaultTo(0);
    
    // Timestamps
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
    
    // Индексы для производительности
    table.index('service_id', 'idx_service_prices_service_id');
    table.index('is_active', 'idx_service_prices_is_active');
    table.index('sort_order', 'idx_service_prices_sort_order');
    
    // Уникальный индекс для предотвращения дублей
    table.unique(['service_id', 'work_name'], 'uq_service_prices_service_work');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('service_prices');
};