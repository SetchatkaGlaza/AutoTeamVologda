// src/middlewares/csrf.js
const crypto = require('crypto');
const { logger } = require('../utils/logger');

// Маршруты, которые не требуют CSRF-защиты
const csrfExcludedRoutes = [
  '/api/',
  '/webhook/',
  '/test-session/',
];

// Функция для проверки, нужно ли игнорировать CSRF
const shouldIgnoreCSRF = (req) => {
  return csrfExcludedRoutes.some(route => req.path.startsWith(route));
};

// Генерация CSRF-токена
const generateToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// ============================================
// MIDDLEWARE 1: Генерация токена и передача в EJS
// (должен быть ПЕРВЫМ, для GET-запросов)
// ============================================
const csrfTokenToLocals = (req, res, next) => {
  if (shouldIgnoreCSRF(req)) {
    res.locals.csrfToken = '';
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
  
  // Для POST-запросов просто передаём токен (если он есть)
  res.locals.csrfToken = req.session.csrfToken || '';
  next();
};

// ============================================
// MIDDLEWARE 2: Проверка токена для POST/PUT/DELETE
// (должен быть ВТОРЫМ, для не-GET запросов)
// ============================================
const csrfMiddleware = (req, res, next) => {
  // Пропускаем исключённые маршруты
  if (shouldIgnoreCSRF(req)) {
    return next();
  }
  
  // GET, HEAD, OPTIONS не требуют проверки
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return next();
  }
  
  // Получаем токен из разных источников
  const bodyToken = req.body && req.body._csrf;
  const queryToken = req.query && req.query._csrf;
  const headerToken = req.headers['x-csrf-token'] || req.headers['x-xsrf-token'];
  
  const submittedToken = bodyToken || queryToken || headerToken;
  const sessionToken = req.session && req.session.csrfToken;
  
  // Проверяем совпадение
  if (!submittedToken || !sessionToken || submittedToken !== sessionToken) {
    logger.warn('CSRF validation failed', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      submittedToken: submittedToken ? 'present' : 'missing',
      sessionToken: sessionToken ? 'present' : 'missing',
    });
    
    // Для AJAX-запросов возвращаем JSON
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(403).json({
        success: false,
        message: 'Неверный CSRF-токен. Обновите страницу и попробуйте снова.',
      });
    }
    
    // Для обычных запросов показываем HTML-страницу
    return res.status(403).render('pages/errors/csrf-error', {
      title: 'Ошибка безопасности',
      message: 'Неверный CSRF-токен. Возможно, срок действия сессии истёк.',
    });
  }
  
  next();
};

// ============================================
// ЭКСПОРТ — ОБА MIDDLEWARE!
// ============================================
module.exports = {
  csrfTokenToLocals,
  csrfMiddleware,
};