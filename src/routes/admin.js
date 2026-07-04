// src/routes/admin.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Middleware для проверки авторизации (будет реализован на этапе 6)
const requireAuth = (req, res, next) => {
  if (req.session && req.session.isAdmin) {
    next();
  } else {
    res.redirect('/admin/login');
  }
};

// Страница логина
router.get('/login', adminController.loginPage);
router.post('/login', adminController.loginSubmit);

// Выход
router.get('/logout', adminController.logout);

// Dashboard (главная админки)
router.get('/', requireAuth, adminController.dashboard);

// Управление услугами
router.get('/services', requireAuth, adminController.servicesList);
router.get('/services/create', requireAuth, adminController.serviceCreate);
router.post('/services/create', requireAuth, adminController.serviceCreateSubmit);
router.get('/services/:id/edit', requireAuth, adminController.serviceEdit);
router.post('/services/:id/edit', requireAuth, adminController.serviceEditSubmit);
router.post('/services/:id/delete', requireAuth, adminController.serviceDelete);

// Управление заявками (CRM)
router.get('/bookings', requireAuth, adminController.bookingsList);
router.get('/bookings/:id', requireAuth, adminController.bookingDetail);
router.post('/bookings/:id/status', requireAuth, adminController.bookingStatusUpdate);

// Управление галереей
router.get('/gallery', requireAuth, adminController.galleryList);
router.post('/gallery/upload', requireAuth, adminController.galleryUpload);
router.post('/gallery/:id/delete', requireAuth, adminController.galleryDelete);

// Управление отзывами
router.get('/reviews', requireAuth, adminController.reviewsList);
router.post('/reviews/:id/approve', requireAuth, adminController.reviewApprove);
router.post('/reviews/:id/reject', requireAuth, adminController.reviewReject);

// Настройки сайта
router.get('/settings', requireAuth, adminController.settings);
router.post('/settings', requireAuth, adminController.settingsSubmit);

// Логи действий
router.get('/logs', requireAuth, adminController.logs);

module.exports = router;