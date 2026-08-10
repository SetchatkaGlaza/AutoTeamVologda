// src/routes/public.js
const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

// ============================================
// ОСНОВНЫЕ МАРШРУТЫ
// ============================================

// Главная страница
router.get('/', publicController.home);

// Страница услуг
router.get('/services', publicController.services);
router.get('/services/:slug', publicController.serviceDetail);

// ============================================
// API: ГАЛЕРЕЯ (для AJAX пагинации и Lightbox)
// ============================================

// API: Пагинация работ
router.get('/api/gallery', async (req, res) => {
  try {
    const galleryService = require('../services/galleryService');
    const page = parseInt(req.query.page) || 1;
    const category = req.query.category || null;
    const limit = parseInt(req.query.limit) || 9;
    
    const data = await galleryService.getPublishedWorks({ page, limit, category });
    
    res.json({
      success: true,
      works: data.works,
      pagination: data.pagination
    });
  } catch (error) {
    logger.error('Error fetching gallery API', { error: error.message });
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
});

// API: Получение работы по slug (для Lightbox)
router.get('/api/gallery/:slug', async (req, res) => {
  try {
    const galleryService = require('../services/galleryService');
    const work = await galleryService.findBySlug(req.params.slug);
    
    if (!work) {
      return res.status(404).json({ success: false, message: 'Работа не найдена' });
    }
    
    res.json({ success: true, work });
  } catch (error) {
    logger.error('Error fetching gallery work', { error: error.message, slug: req.params.slug });
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
});
router.get('/gallery', publicController.gallery);
router.get('/gallery/:id', publicController.galleryDetail);

// Отзывы
router.get('/reviews', publicController.reviews);
router.post('/api/reviews', publicController.submitReview);

// Запись на сервис
router.get('/booking', publicController.booking);
router.post('/booking', publicController.bookingSubmit);
router.post('/api/bookings', publicController.bookingSubmit);

// Контакты
router.get('/contacts', publicController.contacts);
router.post('/contacts', publicController.contactsSubmit);
router.post('/api/contacts', publicController.contactSubmit);

// Политика конфиденциальности
router.get('/privacy', publicController.privacy);

// ============================================
// ТЕСТОВЫЕ МАРШРУТЫ ДЛЯ ПРОВЕРКИ ОШИБОК
// ============================================

// Тест 404 ошибки
router.get('/test-404', (req, res, next) => {
  const { NotFoundError } = require('../utils/errors');
  next(new NotFoundError('Тестовая страница не найдена'));
});

// Тест 500 ошибки
router.get('/test-500', (req, res, next) => {
  throw new Error('Тестовая ошибка сервера');
});

// Тест валидации
router.get('/test-validation', (req, res, next) => {
  const { ValidationError } = require('../utils/errors');
  next(new ValidationError('Неверные данные', [
    { field: 'email', message: 'Email обязателен' },
    { field: 'phone', message: 'Телефон слишком короткий' }
  ]));
});

// Политика конфиденциальности (динамическая страница из БД)
router.get('/privacy-policy', publicController.privacyPolicy);

// ============================================
// ДИНАМИЧЕСКИЕ СТРАНИЦЫ
// ============================================

// О компании
router.get('/about', publicController.about);

// FAQ
router.get('/faq', publicController.faq);

// Условия использования
router.get('/terms', publicController.terms);

// Политика конфиденциальности
router.get('/privacy-policy', publicController.privacyPolicy);

// ============================================
// ТЕСТОВАЯ СТРАНИЦА КОМПОНЕНТОВ (для разработки)
// ============================================
router.get('/components', publicController.components);

// ============================================
// ОБРАБОТКА 404 (должна быть ПОСЛЕДНЕЙ!)
// ============================================

// Обработка 404 для публичных страниц
router.use((req, res) => {
  res.status(404).render('pages/errors/404', {
    title: 'Страница не найдена | AutoTeamVologda',
    url: req.originalUrl,
  });
});

module.exports = router;