// src/middlewares/securityLogger.js
const { securityLogger: securityLoggerInstance } = require('../utils/logger');

// Middleware для логирования событий безопасности
const securityLoggerMiddleware = (req, res, next) => {
  const { method, originalUrl, ip } = req;
  const userAgent = req.get('User-Agent') || 'Unknown';
  
  // Детектируем подозрительные паттерны
  const suspiciousPatterns = [
    /(\.\.\/)/, // Path traversal
    /(\.\.\\)/, // Windows path traversal
    /(union\s+select)/i, // SQL injection
    /(<script|javascript:)/i, // XSS attempts
    /(etc\/passwd|\/proc\/self)/, // File inclusion
    /(\/admin|\/wp-admin|\/phpmyadmin)/i, // Admin panel scanning
  ];
  
  const isSuspicious = suspiciousPatterns.some(pattern => 
    pattern.test(originalUrl) || pattern.test(JSON.stringify(req.body || {}))
  );
  
  if (isSuspicious) {
    securityLoggerInstance.warn('Suspicious request detected', {
      method,
      url: originalUrl,
      ip,
      userAgent,
      body: req.body,
      timestamp: new Date().toISOString(),
    });
  }
  
  // Логируем неудачные попытки авторизации (будет расширено позже)
  if (originalUrl.includes('/admin/login') && method === 'POST') {
    // Здесь будет логирование неудачных попыток входа
    // Реализуем на этапе 6.2
  }
  
  next();
};

module.exports = securityLoggerMiddleware;