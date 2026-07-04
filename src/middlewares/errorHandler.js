// src/middlewares/errorHandler.js
const config = require('../config/env');
const { errorLogger } = require('../utils/logger');
const { AppError } = require('../utils/errors');

// Обработчик 404 - Страница не найдена
const notFoundHandler = (req, res, next) => {
  const error = new Error(`Страница не найдена: ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};

// Глобальный обработчик ошибок
const errorHandler = (err, req, res, next) => {
  // Определяем статус код
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Произошла внутренняя ошибка сервера';
  let details = err.details || null;
  
  // Логируем ошибку
  if (statusCode >= 500) {
    errorLogger.error('Server error', {
      error: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });
  } else {
    errorLogger.warn('Client error', {
      error: err.message,
      statusCode,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
    });
  }
  
  // Обработка CSRF ошибок
  if (err.code === 'EBADCSRFTOKEN') {
    statusCode = 403;
    message = 'Неверный CSRF-токен. Обновите страницу и попробуйте снова.';
  }
  
  // Обработка ошибок валидации Joi
  if (err.isJoi) {
    statusCode = 400;
    message = 'Ошибка валидации данных';
    details = err.details.map(d => ({
      field: d.context.key,
      message: d.message,
    }));
  }
  
  // Обработка ошибок PostgreSQL
  if (err.code === '23505') { // Unique violation
    statusCode = 409;
    message = 'Запись с такими данными уже существует';
  }
  
  // Определяем, что отправить клиенту
  const isDev = config.isDev;
  
  // Для AJAX запросов возвращаем JSON
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(statusCode).json({
      success: false,
      message,
      ...(details && { details }),
      ...(isDev && { stack: err.stack }),
    });
  }
  
  // Для обычных запросов рендерим HTML страницы
  if (statusCode === 404) {
    return res.status(statusCode).render('pages/errors/404', {
      title: 'Страница не найдена | AutoTeamVologda',
      url: req.originalUrl,
    });
  }
  
  if (statusCode === 403) {
    return res.status(statusCode).render('pages/errors/csrf-error', {
      title: 'Ошибка безопасности',
      message,
    });
  }
  
  // Для всех остальных ошибок (500, 400, и т.д.)
  res.status(statusCode).render('pages/errors/500', {
    title: 'Ошибка сервера | AutoTeamVologda',
    error: isDev ? err.message : 'Произошла внутренняя ошибка сервера',
    stack: isDev ? err.stack : null,
  });
};

// Обработчик необработанных исключений (для PM2)
const handleUncaughtException = (err) => {
  errorLogger.error('Uncaught Exception', {
    error: err.message,
    stack: err.stack,
  });
  console.error('❌ Uncaught Exception:', err);
  
  // Закрываем сервер и выходим (PM2 перезапустит)
  process.exit(1);
};

// Обработчик необработанных отклонений промисов
const handleUnhandledRejection = (err, server) => {
  errorLogger.error('Unhandled Rejection', {
    error: err.message,
    stack: err.stack,
  });
  console.error('❌ Unhandled Rejection:', err);
  
  // Закрываем сервер и выходим
  server.close(() => process.exit(1));
};

module.exports = {
  notFoundHandler,
  errorHandler,
  handleUncaughtException,
  handleUnhandledRejection,
};