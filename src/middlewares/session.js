// src/middlewares/session.js
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { Pool } = require('pg');
const config = require('../config/env');
const { logger } = require('../utils/logger');

// Создаем отдельный пул pg.Pool для сессий
// (не используем пул Knex, так как connect-pg-simple требует нативный pg.Pool)
const sessionPool = new Pool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.name,
  user: config.db.user,
  password: config.db.password,
  max: 5, // Максимум 5 соединений для сессий
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Обработка ошибок пула
sessionPool.on('error', (err) => {
  logger.error('Session pool error', {
    error: err.message,
    stack: err.stack,
  });
});

// Настройка сессий
const sessionMiddleware = session({
  // Хранилище сессий в PostgreSQL
  store: new pgSession({
    pool: sessionPool, // Используем нативный pg.Pool
    tableName: 'session', // Название таблицы
    createTableIfMissing: false, // Таблица уже создана миграцией
  }),
  
  // Секретный ключ для подписи cookie
  secret: config.session.secret,
  
  // Название cookie
  name: config.session.name, // 'atv.sid'
  
  // Не сохранять сессию, если она не изменялась
  resave: false,
  
  // Не создавать сессию для каждого запроса (только при изменении)
  saveUninitialized: false,
  
  // Продлевать сессию при каждой активности
  rolling: true,
  
  // Настройки cookie
  cookie: {
    // Время жизни сессии (7 дней)
    maxAge: config.session.maxAge, // 604800000 ms
    
    // HttpOnly — недоступна из JavaScript (защита от XSS)
    httpOnly: true,
    
    // Secure — передавать только по HTTPS (в продакшене)
    secure: config.isProd, // В разработке false, в продакшене true
    
    // SameSite — защита от CSRF
    sameSite: 'lax', // 'lax' для разработки, 'strict' для продакшена
    
    // Путь cookie
    path: '/',
  },
  
  // Логирование ошибок
  logErrors: (err) => {
    logger.error('Session error', {
      error: err.message,
      stack: err.stack,
    });
  },
});

// Экспортируем middleware и пул (для закрытия при остановке сервера)
module.exports = {
  sessionMiddleware,
  sessionPool,
};