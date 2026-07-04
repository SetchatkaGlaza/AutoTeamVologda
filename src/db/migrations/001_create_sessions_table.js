exports.up = function(knex) {
  return knex.schema.createTable('session', (table) => {
    table.string('sid').notNullable().primary();
    table.json('sess').notNullable();
    table.timestamp('expire', { precision: 6 }).notNullable();
    table.index('expire', 'idx_session_expire');
  });
};

exports.down = function(knex) {
  return knex.schema.dropTableIfExists('session');
};