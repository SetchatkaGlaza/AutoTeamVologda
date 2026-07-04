// src/middlewares/sessionHelpers.js
const { logger } = require('../utils/logger');

// Middleware для добавления хелперов сессии в res.locals
const sessionHelpers = (req, res, next) => {
  // Проверка, авторизован ли пользователь
  res.locals.isAuthenticated = () => {
    return req.session && req.session.userId;
  };
  
  // Проверка, является ли пользователь админом
  res.locals.isAdmin = () => {
    return req.session && req.session.isAdmin === true;
  };
  
  // Получить данные текущего пользователя
  res.locals.getCurrentUser = () => {
    if (!req.session || !req.session.userId) return null;
    
    return {
      id: req.session.userId,
      email: req.session.userEmail,
      role: req.session.userRole,
      isAdmin: req.session.isAdmin,
    };
  };
  
  // Установить данные пользователя в сессию (после успешного входа)
  res.login = (user) => {
    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.userRole = user.role;
    req.session.isAdmin = user.role === 'admin';
    req.session.loginTime = Date.now();
    
    // Регенерируем ID сессии для защиты от session fixation
    req.session.regenerate((err) => {
      if (err) {
        logger.error('Session regeneration failed', {
          error: err.message,
          userId: user.id,
        });
      } else {
        logger.info('User logged in', {
          userId: user.id,
          email: user.email,
          sessionId: req.sessionID,
        });
      }
    });
  };
  
  // Очистить сессию (при выходе)
  res.logout = () => {
    const userId = req.session.userId;
    
    req.session.destroy((err) => {
      if (err) {
        logger.error('Session destruction failed', {
          error: err.message,
          userId,
        });
      } else {
        logger.info('User logged out', {
          userId,
        });
      }
    });
  };
  
  // Установить flash-сообщение (показывается один раз)
  res.setFlash = (type, message) => {
    req.session.flash = { type, message };
  };
  
  // Получить и очистить flash-сообщение
  res.getFlash = () => {
    const flash = req.session.flash;
    delete req.session.flash;
    return flash;
  };
  
  next();
};

module.exports = sessionHelpers;