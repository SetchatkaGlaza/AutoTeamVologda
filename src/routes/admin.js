// src/routes/admin.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const adminController = require('../controllers/adminController');
const { loginLimiter } = require('../middlewares/rateLimiter');

// ============================================
// ПУБЛИЧНЫЕ МАРШРУТЫ АДМИНКИ (ВХОД)
// ============================================
router.get('/login', authController.getLogin);
router.post('/login', loginLimiter, authController.postLogin); // Защита от брутфорса

// ============================================
// ЗАЩИЩЕННЫЕ МАРШРУТЫ (ТРЕБУЮТ АВТОРИЗАЦИИ)
// ============================================
const requireAdmin = (req, res, next) => {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    // Обновляем время жизни сессии (rolling)
    req.session.touch();
    return next();
  }
  
  // Если это AJAX-запрос, возвращаем 401
  if (req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  
  // Иначе редирект на страницу входа
  res.redirect('/admin/login');
};

// Применяем middleware ко всем последующим маршрутам
router.use(requireAdmin);

// Дашборд
router.get('/', adminController.dashboard);
router.get('/dashboard', adminController.dashboard);

// Выход
router.get('/logout', authController.logout);

// TODO: Здесь будут добавлены маршруты /services, /bookings, /gallery и т.д.

module.exports = router;