// src/app.js
const express = require('express');
const path = require('path');
const app = express();

// ============================================
// ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ ДЛЯ EJS (ВСЕГДА ПЕРВЫМ!)
// ============================================
app.use((req, res, next) => {
  res.locals.currentUrl = req.originalUrl;
  res.locals.isDev = process.env.NODE_ENV === 'development';
  res.locals.appUrl = process.env.APP_URL || 'http://localhost:3000';
  res.locals.currentYear = new Date().getFullYear();
  next();
});

// Импортируем middleware
const securityMiddleware = require('./middlewares/security');
const corsMiddleware = require('./middlewares/cors');
const { globalLimiter } = require('./middlewares/rateLimiter');
const requestLogger = require('./middlewares/requestLogger');
const securityLoggerMiddleware = require('./middlewares/securityLogger');
const { sessionMiddleware } = require('./middlewares/session');
const sessionHelpers = require('./middlewares/sessionHelpers');
const { csrfMiddleware, csrfTokenToLocals } = require('./middlewares/csrf');
const loadSettings = require('./middlewares/loadSettings');

// ============================================
// MIDDLEWARE ЛОГИРОВАНИЯ
// ============================================
app.use(requestLogger);
app.use(securityLoggerMiddleware);

// ============================================
// MIDDLEWARE БЕЗОПАСНОСТИ
// ============================================
app.use(securityMiddleware);
app.use(corsMiddleware);
app.use(globalLimiter);

// ============================================
// MIDDLEWARE СЕССИЙ
// ============================================
app.use(sessionMiddleware);
app.use(sessionHelpers);

// ============================================
// ПАРСЕРЫ BODY
// ============================================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ============================================
// СТАТИЧЕСКИЕ ФАЙЛЫ (СТРОГО ДО РОУТОВ!)
// ============================================
app.use(express.static(path.join(__dirname, '../public')));

// ============================================
// MIDDLEWARE ЗАГРУЗКИ НАСТРОЕК САЙТА
// ============================================
app.use(loadSettings);

// ============================================
// MIDDLEWARE CSRF-ЗАЩИТЫ
// ============================================
app.use(csrfTokenToLocals);
app.use(csrfMiddleware);

// ============================================
// ИМПОРТ И ПОДКЛЮЧЕНИЕ РОУТЕРОВ (СТРОГО ПОСЛЕ ВСЕХ MIDDLEWARE!)
// ============================================
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');
const apiRoutes = require('./routes/api');

app.use('/api', apiRoutes);
app.use('/admin', adminRoutes);
app.use('/', publicRoutes);

module.exports = app;