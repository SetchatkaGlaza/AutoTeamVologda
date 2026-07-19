// src/middlewares/rateLimiter.js
const rateLimit = require('express-rate-limit');
const { logger } = require('../utils/logger');

// ============================================
// ГЛОБАЛЬНЫЙ ЛИМИТЕР (для всех запросов)
// ============================================
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // Максимум 100 запросов с одного IP за 15 минут
  message: { 
    success: false, 
    message: 'Слишком много запросов. Пожалуйста, попробуйте позже.' 
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ============================================
// ЛИМИТЕР ДЛЯ АВТОРИЗАЦИИ (защита от брутфорса)
// ============================================
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 5, // Максимум 5 попыток
  message: { 
    success: false, 
    message: 'Слишком много попыток входа. Пожалуйста, попробуйте через 15 минут.' 
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next, options) => {
    logger.warn('Brute force attempt detected', { ip: req.ip, url: req.url });
    res.status(429).json(options.message);
  },
});

// Экспортируем ОБА лимитера
module.exports = { globalLimiter, loginLimiter };