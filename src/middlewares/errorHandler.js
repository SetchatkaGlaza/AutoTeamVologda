// src/middlewares/errorHandler.js
const { logger } = require('../utils/logger');

/**
 * Обработчик ошибки 404 (Страница не найдена)
 */
const notFoundHandler = (req, res, next) => {
  const publicController = require('../controllers/publicController');
  publicController.notFound(req, res);
};

/**
 * Глобальный обработчик ошибок (500 и другие)
 */
const errorHandler = (err, req, res, next) => {
  logger.error('Global error handler', {
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
  });

  // Если это AJAX-запрос, возвращаем JSON
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Внутренняя ошибка сервера',
    });
  }

  // Иначе рендерим страницу 500
  res.status(err.status || 500).render('pages/errors/500', {
    title: 'Ошибка сервера | AutoTeamVologda',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Что-то пошло не так',
  });
};

/**
 * Обработка необработанных обещаний (Unhandled Rejection)
 */
const handleUnhandledRejection = (err, server) => {
  logger.error('Unhandled Rejection', { error: err.message, stack: err.stack });
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
};

/**
 * Обработка необработанных исключений (Uncaught Exception)
 */
const handleUncaughtException = (err) => {
  logger.error('Uncaught Exception', { error: err.message, stack: err.stack });
  process.exit(1);
};

// Экспортируем именно те имена, которые ожидаются в server.js
module.exports = {
  notFoundHandler,
  errorHandler,
  handleUncaughtException,
  handleUnhandledRejection,
};