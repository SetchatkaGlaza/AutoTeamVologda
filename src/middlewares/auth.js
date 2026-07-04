// src/middlewares/auth.js
const { logger, securityLogger } = require('../utils/logger');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

// ============================================
// MIDDLEWARE: requireAuth
// Проверяет, авторизован ли пользователь
// ============================================
const requireAuth = (req, res, next) => {
  // Проверяем наличие сессии и userId
  if (!req.session || !req.session.userId) {
    // Логируем попытку несанкционированного доступа
    securityLogger.warn('Unauthorized access attempt', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });
    
    // Для AJAX запросов возвращаем JSON
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(401).json({
        success: false,
        message: 'Требуется авторизация',
        redirect: '/admin/login',
      });
    }
    
    // Для обычных запросов делаем редирект на страницу входа
    return res.redirect('/admin/login');
  }
  
  // Rolling session: продлеваем сессию при каждом запросе
  req.session.touch();
  
  next();
};

// ============================================
// MIDDLEWARE: requireAdmin
// Проверяет, является ли пользователь администратором
// ============================================
const requireAdmin = (req, res, next) => {
  // Сначала проверяем авторизацию
  if (!req.session || !req.session.userId) {
    securityLogger.warn('Unauthorized access attempt to admin area', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(401).json({
        success: false,
        message: 'Требуется авторизация',
        redirect: '/admin/login',
      });
    }
    
    return res.redirect('/admin/login');
  }
  
  // Проверяем роль пользователя
  if (!req.session.isAdmin || req.session.userRole !== 'admin') {
    securityLogger.warn('Forbidden access attempt to admin area', {
      userId: req.session.userId,
      userEmail: req.session.userEmail,
      userRole: req.session.userRole,
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
    });
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(403).json({
        success: false,
        message: 'Доступ запрещен. Требуются права администратора.',
      });
    }
    
    return res.status(403).render('pages/errors/403', {
      title: 'Доступ запрещен | AutoTeamVologda',
      message: 'У вас нет прав для доступа к этой странице.',
    });
  }
  
  // Rolling session: продлеваем сессию при каждом запросе
  req.session.touch();
  
  // Логируем успешный доступ к админке
  logger.info('Admin access granted', {
    userId: req.session.userId,
    userEmail: req.session.userEmail,
    url: req.originalUrl,
    ip: req.ip,
  });
  
  next();
};

// ============================================
// MIDDLEWARE: requireManager
// Проверяет, является ли пользователь менеджером или админом
// ============================================
const requireManager = (req, res, next) => {
  // Сначала проверяем авторизацию
  if (!req.session || !req.session.userId) {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(401).json({
        success: false,
        message: 'Требуется авторизация',
        redirect: '/admin/login',
      });
    }
    
    return res.redirect('/admin/login');
  }
  
  // Проверяем роль (admin или manager)
  const allowedRoles = ['admin', 'manager'];
  if (!allowedRoles.includes(req.session.userRole)) {
    securityLogger.warn('Forbidden access attempt (insufficient role)', {
      userId: req.session.userId,
      userRole: req.session.userRole,
      requiredRoles: allowedRoles,
      url: req.originalUrl,
    });
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(403).json({
        success: false,
        message: 'Доступ запрещен. Недостаточно прав.',
      });
    }
    
    return res.status(403).render('pages/errors/403', {
      title: 'Доступ запрещен | AutoTeamVologda',
      message: 'У вас нет прав для доступа к этой странице.',
    });
  }
  
  // Rolling session
  req.session.touch();
  
  next();
};

// ============================================
// MIDDLEWARE: checkSessionExpiry
// Проверяет, не истекла ли сессия
// ============================================
const checkSessionExpiry = (req, res, next) => {
  if (req.session && req.session.userId) {
    const loginTime = req.session.loginTime;
    const now = Date.now();
    const sessionAge = now - loginTime;
    
    // Если сессия старше 7 дней (604800000 ms), принудительно завершаем
    if (sessionAge > 604800000) {
      securityLogger.warn('Session expired, forcing logout', {
        userId: req.session.userId,
        sessionAge: `${Math.floor(sessionAge / 3600000)} hours`,
      });
      
      req.session.destroy((err) => {
        if (err) {
          logger.error('Error destroying expired session', {
            error: err.message,
          });
        }
        
        if (req.xhr || req.headers.accept?.includes('application/json')) {
          return res.status(401).json({
            success: false,
            message: 'Сессия истекла. Пожалуйста, войдите снова.',
            redirect: '/admin/login',
          });
        }
        
        // Устанавливаем flash-сообщение
        req.session.flash = {
          type: 'warning',
          message: 'Ваша сессия истекла. Пожалуйста, войдите снова.',
        };
        
        return res.redirect('/admin/login');
      });
      
      return;
    }
  }
  
  next();
};

// ============================================
// MIDDLEWARE: addUserInfoToLocals
// Добавляет информацию о пользователе в res.locals для EJS
// ============================================
const addUserInfoToLocals = (req, res, next) => {
  if (req.session && req.session.userId) {
    res.locals.currentUser = {
      id: req.session.userId,
      email: req.session.userEmail,
      role: req.session.userRole,
      isAdmin: req.session.isAdmin,
      loginTime: req.session.loginTime,
    };
    
    res.locals.isAuthenticated = true;
  } else {
    res.locals.currentUser = null;
    res.locals.isAuthenticated = false;
  }
  
  next();
};

module.exports = {
  requireAuth,
  requireAdmin,
  requireManager,
  checkSessionExpiry,
  addUserInfoToLocals,
};