// src/routes/admin.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { requireAdmin, addUserInfoToLocals } = require('../middlewares/auth');

// Middleware для добавления информации о пользователе в locals
router.use(addUserInfoToLocals);

// Страница логина (без защиты)
router.get('/login', adminController.loginPage);
router.post('/login', adminController.loginSubmit);

// Выход
router.get('/logout', adminController.logout);

// ============================================
// ЗАЩИЩЕННЫЕ МАРШРУТЫ (требуют requireAdmin)
// ============================================

// Dashboard (главная админки)
router.get('/', requireAdmin, adminController.dashboard);

// Управление услугами
router.get('/services', requireAdmin, adminController.servicesList);
router.get('/services/create', requireAdmin, adminController.serviceCreate);
router.post('/services/create', requireAdmin, adminController.serviceCreateSubmit);
router.get('/services/:id/edit', requireAdmin, adminController.serviceEdit);
router.post('/services/:id/edit', requireAdmin, adminController.serviceEditSubmit);
router.post('/services/:id/delete', requireAdmin, adminController.serviceDelete);

// Управление заявками (CRM)
router.get('/bookings', requireAdmin, adminController.bookingsList);
router.get('/bookings/:id', requireAdmin, adminController.bookingDetail);
router.post('/bookings/:id/status', requireAdmin, adminController.bookingStatusUpdate);

// Управление галереей
router.get('/gallery', requireAdmin, adminController.galleryList);
router.post('/gallery/upload', requireAdmin, adminController.galleryUpload);
router.post('/gallery/:id/delete', requireAdmin, adminController.galleryDelete);

// Управление отзывами
router.get('/reviews', requireAdmin, adminController.reviewsList);
router.post('/reviews/:id/approve', requireAdmin, adminController.reviewApprove);
router.post('/reviews/:id/reject', requireAdmin, adminController.reviewReject);

// Настройки сайта
router.get('/settings', requireAdmin, adminController.settings);
router.post('/settings', requireAdmin, adminController.settingsSubmit);

// Логи действий
router.get('/logs', requireAdmin, adminController.logs);

module.exports = router;