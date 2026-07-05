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
// MIDDLEWARE ЗАГРУЗКИ НАСТРОЕК САЙТА (НОВЫЙ)
// ============================================
app.use(loadSettings);

// ============================================
// MIDDLEWARE CSRF-ЗАЩИТЫ
// ============================================
app.use(csrfTokenToLocals);
app.use(csrfMiddleware);

// ============================================
// БАЗОВЫЕ MIDDLEWARE
// ============================================
app.set('trust proxy', 1);

module.exports = app;