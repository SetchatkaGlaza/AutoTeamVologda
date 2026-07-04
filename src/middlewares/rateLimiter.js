// src/middlewares/rateLimiter.js
const rateLimit = require('express-rate-limit');
const config = require('../config/env');

// Глобальный rate limiter (защита от DDoS)
const globalLimiter = rateLimit({
  windowMs: config.security.rateLimitWindowMs, // 15 минут (900000 ms)
  max: config.security.rateLimitMaxRequests, // 100 запросов с IP
  message: {
    success: false,
    message: 'Слишком много запросов с этого IP. Пожалуйста, попробуйте позже.',
  },
  standardHeaders: true, // Возвращать заголовки RateLimit-*
  legacyHeaders: false, // Не возвращать устаревшие заголовки X-RateLimit-*
  skip: (req) => config.isDev, // В режиме разработки не ограничиваем
});

// Rate limiter для авторизации (защита от брутфорса)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 5, // 5 попыток входа с одного IP
  message: {
    success: false,
    message: 'Слишком много попыток входа. Пожалуйста, попробуйте через 15 минут.',
  },
  skipSuccessfulRequests: true, // Не считать успешные попытки
});

// Rate limiter для форм (защита от спама)
const formLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 минут
  max: 3, // 3 отправки формы с одного IP
  message: {
    success: false,
    message: 'Слишком много отправок формы. Пожалуйста, попробуйте позже.',
  },
});

// Rate limiter для API (более мягкий)
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 60, // 60 запросов к API с одного IP
  message: {
    success: false,
    message: 'Слишком много запросов к API. Пожалуйста, попробуйте позже.',
  },
});

module.exports = {
  globalLimiter,
  authLimiter,
  formLimiter,
  apiLimiter,
};