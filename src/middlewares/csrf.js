// src/middlewares/csrf.js
const crypto = require('crypto');
const { logger } = require('../utils/logger');

// Маршруты, которые не требуют CSRF-защиты
const csrfExcludedRoutes = [
  '/api/',
  '/webhook/',
  '/test-session/',
];

const shouldIgnoreCSRF = (req) => {
  return csrfExcludedRoutes.some(route => req.path.startsWith(route));
};

// Генерация CSRF-токена
const generateToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Middleware для генерации и проверки CSRF-токена
const csrfMiddleware = (req, res, next) => {
  if (shouldIgnoreCSRF(req)) {
    return next();
  }
  
  // Для GET-запросов генерируем токен и сохраняем в сессию
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    if (!req.session.csrfToken) {
      req.session.csrfToken = generateToken();
    }
    res.locals.csrfToken = req.session.csrfToken;
    return next();
  }
  
  // Для POST/PUT/DELETE проверяем токен
  const bodyToken = req.body && req.body._csrf;
  const queryToken = req.query && req.query._csrf;
  const headerToken = req.headers['x-csrf-token'] || req.headers['x-xsrf-token'];
  
  const submittedToken = bodyToken || queryToken || headerToken;
  
  if (!submittedToken || submittedToken !== req.session.csrfToken) {
    logger.warn('CSRF validation failed', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      submittedToken: submittedToken ? 'present' : 'missing',
      sessionToken: req.session.csrfToken ? 'present' : 'missing',
    });
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(403).json({
        success: false,
        message: 'Неверный CSRF-токен. Обновите страницу и попробуйте снова.',
      });
    }
    
    return res.status(403).render('pages/errors/csrf-error', {
      title: 'Ошибка безопасности',
      message: 'Неверный CSRF-токен. Возможно, срок действия сессии истек.',
    });
  }
  
  next();
};

module.exports = {
  csrfMiddleware,
};