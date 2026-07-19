// src/middlewares/session.js
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { Pool } = require('pg');
const config = require('../config/env');

// Создаем пул подключений для хранения сессий
const pool = new Pool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.database,
  user: config.db.user,
  password: config.db.password,
});

const sessionStore = new pgSession({
  pool: pool,
  tableName: 'session',
  createTableIfMissing: true,
});

const sessionMiddleware = session({
  store: sessionStore,
  secret: config.session.secret,
  resave: false,
  saveUninitialized: false,
  name: 'atv_admin_sid', // Имя куки
  cookie: {
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 дней
    httpOnly: true, // Защита от XSS
    secure: config.env === 'production', // Только HTTPS на продакшене
    sameSite: 'strict', // Защита от CSRF
  },
  rolling: true, // Обновлять время жизни сессии при каждом запросе
});

// Экспортируем И middleware, И pool для корректного закрытия в server.js
module.exports = {
  sessionMiddleware,
  sessionPool: pool,
};