// src/controllers/publicController.js
const { logger } = require('../utils/logger');

// Главная страница
exports.home = (req, res) => {
  res.render('pages/home/index', {
    title: 'AutoTeamVologda — Профессиональный ремонт автомобилей в Вологде',
    metaDescription: 'Автосервис AutoTeamVologda в Вологде. Качественный ремонт автомобилей любых марок. Диагностика, кузовной ремонт, покраска, шиномонтаж.',
  });
};

// Страница услуг
exports.services = (req, res) => {
  res.render('pages/services/index', {
    title: 'Услуги автосервиса | AutoTeamVologda',
    metaDescription: 'Полный спектр услуг автосервиса в Вологде: диагностика, кузовной ремонт, покраска, шиномонтаж, замена масла и фильтров.',
  });
};

// Детальная страница услуги
exports.serviceDetail = (req, res) => {
  const { slug } = req.params;
  
  // Здесь будет запрос к БД для получения услуги по slug
  // Пока что возвращаем заглушку
  res.render('pages/services/detail', {
    title: `${slug} | AutoTeamVologda`,
    serviceSlug: slug,
  });
};

// Галерея
exports.gallery = (req, res) => {
  res.render('pages/gallery/index', {
    title: 'Галерея работ | AutoTeamVologda',
    metaDescription: 'Примеры наших работ: кузовной ремонт, покраска, полировка автомобилей в Вологде.',
  });
};

// Детальная страница галереи
exports.galleryDetail = (req, res) => {
  const { id } = req.params;
  
  res.render('pages/gallery/detail', {
    title: 'Работа из галереи | AutoTeamVologda',
    galleryId: id,
  });
};

// Отзывы
exports.reviews = (req, res) => {
  res.render('pages/reviews/index', {
    title: 'Отзывы клиентов | AutoTeamVologda',
    metaDescription: 'Отзывы наших клиентов о качестве услуг автосервиса AutoTeamVologda в Вологде.',
  });
};

// Запись на сервис
exports.booking = (req, res) => {
  res.render('pages/booking/index', {
    title: 'Запись на сервис | AutoTeamVologda',
    metaDescription: 'Запишитесь на ремонт автомобиля в автосервис AutoTeamVologda в Вологде онлайн.',
  });
};

// Обработка формы записи
exports.bookingSubmit = (req, res) => {
  const { name, phone, service, date, comment } = req.body;
  
  logger.info('New booking request', {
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
    message: 'Заявка успешно отправлена! Мы свяжемся с вами в ближайшее время.',
  });
};

// Контакты
exports.contacts = (req, res) => {
  res.render('pages/contacts/index', {
    title: 'Контакты | AutoTeamVologda',
    metaDescription: 'Контактная информация автосервиса AutoTeamVologda в Вологде. Адрес, телефон, режим работы.',
  });
};

// Обработка формы контактов
exports.contactsSubmit = (req, res) => {
  const { name, email, phone, message } = req.body;
  
  logger.info('New contact request', {
    name,
    email,
    phone,
    message,
    ip: req.ip,
  });
  
  // Здесь будет сохранение в БД и отправка email
  
  res.json({
    success: true,
    message: 'Сообщение успешно отправлено! Мы ответим вам в ближайшее время.',
  });
};

// Политика конфиденциальности
exports.privacy = (req, res) => {
  res.render('pages/privacy/index', {
    title: 'Политика конфиденциальности | AutoTeamVologda',
  });
};