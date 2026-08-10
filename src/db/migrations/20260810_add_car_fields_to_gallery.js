exports.up = function(knex) {
  return knex.schema.alterTable('gallery', (table) => {
    table.string('car_brand', 100);
    table.string('car_model', 100);
  });
};

exports.down = function(knex) {
  return knex.schema.alterTable('gallery', (table) => {
    table.dropColumn('car_brand');
    table.dropColumn('car_model');
  });
};