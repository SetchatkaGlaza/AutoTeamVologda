// src/middlewares/sessionHelpers.js
/**
 * Middleware для обновления времени жизни сессии (rolling)
 */
module.exports = (req, res, next) => {
  if (req.session) {
    req.session.touch(); // Обновляем время жизни сессии при каждом запросе
  }
  next();
};