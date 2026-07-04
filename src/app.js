// src/app.js
const express = require('express');
const app = express();

// Импортируем middleware
const securityMiddleware = require('./middlewares/security');
const corsMiddleware = require('./middlewares/cors');
const { globalLimiter } = require('./middlewares/rateLimiter');
const requestLogger = require('./middlewares/requestLogger');
const securityLoggerMiddleware = require('./middlewares/securityLogger');
const { sessionMiddleware } = require('./middlewares/session');
const sessionHelpers = require('./middlewares/sessionHelpers');

// ============================================
// MIDDLEWARE ЛОГИРОВАНИЯ (должны быть первыми)
// ============================================

// Логирование HTTP-запросов
app.use(requestLogger);

// Логирование событий безопасности
app.use(securityLoggerMiddleware);

// ============================================
// MIDDLEWARE БЕЗОПАСНОСТИ
// ============================================

// Helmet (защита заголовков)
app.use(securityMiddleware);

// CORS (контроль междоменных запросов)
app.use(corsMiddleware);

// Global Rate Limiter (защита от DDoS)
app.use(globalLimiter);

// ============================================
// MIDDLEWARE СЕССИЙ
// ============================================

// Express Session (хранение в PostgreSQL)
app.use(sessionMiddleware);

// Хелперы для работы с сессиями
app.use(sessionHelpers);

// ============================================
// БАЗОВЫЕ MIDDLEWARE
// ============================================

// Trust proxy (важно для rate limiting за Nginx)
app.set('trust proxy', 1);

// Экспортируем приложение
module.exports = app;