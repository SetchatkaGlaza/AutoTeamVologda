// src/routes/api.js
const express = require('express');
const router = express.Router();
const apiController = require('../controllers/apiController');

// API для форм (без CSRF-защиты, используется X-CSRF-Token)
router.post('/booking', apiController.submitBooking);
router.post('/contact', apiController.submitContact);
router.post('/review', apiController.submitReview);

// API для получения данных
router.get('/services', apiController.getServices);
router.get('/services/:slug', apiController.getServiceBySlug);
router.get('/gallery', apiController.getGallery);
router.get('/reviews', apiController.getReviews);

// API для SVG-конфигуратора
router.post('/calculate-price', apiController.calculatePrice);

// API для поиска
router.get('/search', apiController.search);

module.exports = router;