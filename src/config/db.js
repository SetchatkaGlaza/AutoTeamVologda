// src/config/db.js
const knex = require('knex');
const config = require('./env');

// Конфигурация Knex для PostgreSQL
const knexConfig = {
  client: 'pg',
  connection: {
    host: config.db.host,
    port: config.db.port,
    database: config.db.name,
    user: config.db.user,
    password: config.db.password,
    timezone: 'UTC',
  },
  pool: {
    min: config.db.pool.min,
    max: config.db.pool.max,
    // Обработка ошибок соединения
    afterCreate: (conn, done) => {
      conn.query('SELECT 1', (err) => {
        done(err, conn);
      });
    },
  },
  migrations: {
    directory: './src/db/migrations',
    tableName: 'knex_migrations',
  },
  seeds: {
    directory: './src/db/seeds',
  },
  // Логирование SQL-запросов в режиме разработки
  debug: config.isDev,
};

// Создаем экземпляр Knex
const db = knex(knexConfig);

module.exports = {
  db,
  knexConfig,
};