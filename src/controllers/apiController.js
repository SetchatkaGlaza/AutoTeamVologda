// src/controllers/apiController.js
const { logger } = require('../utils/logger');

// Отправка заявки на запись
exports.submitBooking = (req, res) => {
  const { name, phone, service, date, comment } = req.body;
  
  logger.info('API: New booking request', {
    name,
    phone,
    service,
    date,
    comment,
    ip: req.ip,
  });
  
  // Здесь будет сохранение в БД и отправка уведомлений
  
  res.json({
    success: true,
    message: 'Заявка успешно отправлена',
  });
};

// Отправка контактной формы
exports.submitContact = (req, res) => {
  const { name, email, phone, message } = req.body;
  
  logger.info('API: New contact request', {
    name,
    email,
    phone,
    message,
    ip: req.ip,
  });
  
  // Здесь будет сохранение в БД и отправка email
  
  res.json({
    success: true,
    message: 'Сообщение успешно отправлено',
  });
};

// Отправка отзыва
exports.submitReview = (req, res) => {
  const { name, email, rating, text } = req.body;
  
  logger.info('API: New review submitted', {
    name,
    email,
    rating,
    text,
    ip: req.ip,
  });
  
  // Здесь будет сохранение в БД (отзыв требует модерации)
  
  res.json({
    success: true,
    message: 'Отзыв отправлен на модерацию',
  });
};

// Получение списка услуг
exports.getServices = (req, res) => {
  // Здесь будет запрос к БД
  const services = [
    { id: 1, name: 'Кузовной ремонт', slug: 'body-repair', price: 'от 5000₽' },
    { id: 2, name: 'Покраска', slug: 'painting', price: 'от 8000₽' },
    { id: 3, name: 'Шиномонтаж', slug: 'tire-service', price: 'от 1500₽' },
  ];
  
  res.json({
    success: true,
    data: services,
  });
};

// Получение услуги по slug
exports.getServiceBySlug = (req, res) => {
  const { slug } = req.params;
  
  // Здесь будет запрос к БД
  res.json({
    success: true,
    data: {
      id: 1,
      name: 'Кузовной ремонт',
      slug: slug,
      description: 'Профессиональный кузовной ремонт любых автомобилей',
      price: 'от 5000₽',
    },
  });
};

// Получение галереи
exports.getGallery = (req, res) => {
  // Здесь будет запрос к БД
  const gallery = [
    { id: 1, title: 'Кузовной ремонт BMW', before: '/images/before1.jpg', after: '/images/after1.jpg' },
    { id: 2, title: 'Покраска Mercedes', before: '/images/before2.jpg', after: '/images/after2.jpg' },
  ];
  
  res.json({
    success: true,
    data: gallery,
  });
};

// Получение отзывов
exports.getReviews = (req, res) => {
  // Здесь будет запрос к БД
  const reviews = [
    { id: 1, name: 'Иван Петров', rating: 5, text: 'Отличный сервис!', date: '2026-07-01' },
    { id: 2, name: 'Мария Сидорова', rating: 4, text: 'Хорошая работа', date: '2026-07-03' },
  ];
  
  res.json({
    success: true,
    data: reviews,
  });
};

// Расчет стоимости через SVG-конфигуратор
exports.calculatePrice = (req, res) => {
  const { service, area, complexity } = req.body;
  
  // Здесь будет логика расчета стоимости
  const basePrice = 5000;
  const areaMultiplier = area === 'large' ? 2 : 1;
  const complexityMultiplier = complexity === 'high' ? 1.5 : 1;
  
  const totalPrice = basePrice * areaMultiplier * complexityMultiplier;
  
  res.json({
    success: true,
    data: {
      price: totalPrice,
      currency: 'RUB',
      breakdown: {
        base: basePrice,
        area: areaMultiplier,
        complexity: complexityMultiplier,
      },
    },
  });
};

// Поиск
exports.search = (req, res) => {
  const { q } = req.query;
  
  // Здесь будет поиск по БД
  const results = [
    { type: 'service', title: 'Кузовной ремонт', url: '/services/body-repair' },
    { type: 'service', title: 'Покраска', url: '/services/painting' },
  ];
  
  res.json({
    success: true,
    data: results,
  });
};