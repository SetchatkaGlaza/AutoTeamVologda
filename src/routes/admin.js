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

// ============================================
// МАРШРУТЫ УСЛУГ
// ============================================
router.get('/services', adminController.getServices);
router.get('/services/create', adminController.getServiceForm);
router.post('/services', adminController.createService);
router.get('/services/:id/edit', adminController.getServiceForm);
router.post('/services/:id', adminController.updateService);
router.post('/services/:id/delete', adminController.deleteService);

// ============================================
// МАРШРУТЫ CRM (ЗАЯВКИ)
// ============================================
router.get('/bookings', adminController.getBookings);
router.post('/bookings/:id/status', adminController.updateBookingStatus);
router.post('/bookings/:id/delete', adminController.deleteBooking);

// ============================================
// МАРШРУТЫ ГАЛЕРЕИ (с загрузкой файлов)
// ============================================
const { upload, processImages } = require('../middlewares/galleryUpload');
const { csrfAfterMulter } = require('../middlewares/csrf'); // ← ИМПОРТИРУЕМ!

router.get('/gallery', adminController.getGallery);
router.get('/gallery/create', adminController.getGalleryForm);
// ПОРЯДОК ВАЖЕН: upload → csrfAfterMulter → processImages → controller
router.post('/gallery', upload, csrfAfterMulter, processImages, adminController.createGalleryItem);
router.get('/gallery/:id/edit', adminController.getGalleryForm);
router.post('/gallery/:id', upload, csrfAfterMulter, processImages, adminController.updateGalleryItem);
router.post('/gallery/:id/delete', adminController.deleteGalleryItem);

// ============================================
// МАРШРУТЫ ОТЗЫВОВ
// ============================================
router.get('/reviews', adminController.getReviews);
router.post('/reviews/:id/toggle', adminController.toggleReviewPublished);
router.post('/reviews/:id/reply', adminController.saveReviewReply);
router.post('/reviews/:id/reject', adminController.rejectReview); // ← НОВЫЙ!
router.post('/reviews/:id/delete', adminController.deleteReview);

module.exports = router;