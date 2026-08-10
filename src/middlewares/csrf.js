const crypto = require('crypto');
const { logger } = require('../utils/logger');

// Маршруты, которые не требуют CSRF-защиты
// ВАЖНО: Добавляем /admin/gallery, т.к. там используется multer (multipart/form-data)
// и CSRF проверяется ПОСЛЕ multer в самом роуте
const csrfExcludedRoutes = [
  '/api/',
  '/webhook/',
  '/test-session/',
  '/admin/gallery', // ← ДОБАВЛЕНО! Multer парсит форму, проверка внутри роута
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
    // Для исключённых маршрутов всё равно генерируем токен для GET
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
      if (!req.session.csrfToken) {
        req.session.csrfToken = generateToken();
      }
      res.locals.csrfToken = req.session.csrfToken;
    } else {
      res.locals.csrfToken = req.session?.csrfToken || '';
    }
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
  // Пропускаем исключённые маршруты (включая /admin/gallery)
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
// MIDDLEWARE 3: Проверка CSRF ПОСЛЕ multer
// Используется в роутах с загрузкой файлов (multipart/form-data)
// ============================================
const csrfAfterMulter = (req, res, next) => {
  // К этому моменту multer уже распарсил req.body и req.files
  const bodyToken = req.body && req.body._csrf;
  const queryToken = req.query && req.query._csrf;
  const headerToken = req.headers['x-csrf-token'] || req.headers['x-xsrf-token'];
  
  const submittedToken = bodyToken || queryToken || headerToken;
  const sessionToken = req.session && req.session.csrfToken;
  
  if (!submittedToken || !sessionToken || submittedToken !== sessionToken) {
    logger.warn('CSRF validation failed (after multer)', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      submittedToken: submittedToken ? 'present' : 'missing',
      sessionToken: sessionToken ? 'present' : 'missing',
      bodyKeys: req.body ? Object.keys(req.body) : [],
    });
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(403).json({
        success: false,
        message: 'Неверный CSRF-токен. Обновите страницу и попробуйте снова.',
      });
    }
    
    return res.status(403).render('pages/errors/csrf-error', {
      title: 'Ошибка безопасности',
      message: 'Неверный CSRF-токен. Возможно, срок действия сессии истёк.',
    });
  }
  
  next();
};

// ============================================
// ЭКСПОРТ — ВСЕ ТРИ MIDDLEWARE!
// ============================================
module.exports = {
  csrfTokenToLocals,
  csrfMiddleware,
  csrfAfterMulter, // ← НОВЫЙ ЭКСПОРТ!
};