// src/routes/public.js
const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

// Главная страница
router.get('/', publicController.home);

// Страница услуг
router.get('/services', publicController.services);
router.get('/services/:slug', publicController.serviceDetail);

// Галерея
router.get('/gallery', publicController.gallery);
router.get('/gallery/:id', publicController.galleryDetail);

// Отзывы
router.get('/reviews', publicController.reviews);

// Запись на сервис
router.get('/booking', publicController.booking);
router.post('/booking', publicController.bookingSubmit);

// Контакты
router.get('/contacts', publicController.contacts);
router.post('/contacts', publicController.contactsSubmit);

// Политика конфиденциальности
router.get('/privacy', publicController.privacy);

// Обработка 404 для публичных страниц
router.use((req, res) => {
  res.status(404).render('pages/errors/404', {
    title: 'Страница не найдена',
    url: req.originalUrl,
  });
});

module.exports = router;