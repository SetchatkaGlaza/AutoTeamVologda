// src/app.js
const express = require('express');
const app = express();

// Импортируем middleware
const securityMiddleware = require('./middlewares/security');
const corsMiddleware = require('./middlewares/cors');
const { globalLimiter } = require('./middlewares/rateLimiter');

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
// БАЗОВЫЕ MIDDLEWARE (будут расширены позже)
// ============================================

// Trust proxy (важно для rate limiting за Nginx)
app.set('trust proxy', 1);

// Экспортируем приложение
module.exports = app;