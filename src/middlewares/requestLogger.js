// src/middlewares/requestLogger.js
const { logger } = require('../utils/logger');

// Middleware для логирования HTTP-запросов
const requestLogger = (req, res, next) => {
  const start = Date.now();
  const { method, originalUrl, ip } = req;
  const userAgent = req.get('User-Agent') || 'Unknown';
  
  // Логируем начало запроса (только в dev)
  if (process.env.NODE_ENV === 'development') {
    logger.debug('→ Request started', {
      method,
      url: originalUrl,
      ip,
      userAgent,
    });
  }
  
  // Перехватываем событие завершения запроса
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    
    const logData = {
      method,
      url: originalUrl,
      statusCode,
      duration: `${duration}ms`,
      ip,
      userAgent,
      contentLength: res.get('Content-Length') || 0,
    };
    
    // Выбираем уровень логирования в зависимости от статуса
    if (statusCode >= 500) {
      logger.error('Server error', logData);
    } else if (statusCode >= 400) {
      logger.warn('Client error', logData);
    } else if (statusCode >= 300) {
      logger.info('Redirect', logData);
    } else {
      logger.info('Request completed', logData);
    }
  });
  
  next();
};

module.exports = requestLogger;