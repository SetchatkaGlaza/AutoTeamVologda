// src/controllers/adminController.js
const bcrypt = require('bcrypt');
const { logger } = require('../utils/logger');
const config = require('../config/env');

// Страница логина
exports.loginPage = (req, res) => {
  if (req.session && req.session.isAdmin) {
    return res.redirect('/admin');
  }
  
  res.render('pages/admin/login', {
    title: 'Вход в админ-панель | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};

// Обработка логина
exports.loginSubmit = async (req, res) => {
  const { email, password } = req.body;
  
  try {
    // Здесь будет запрос к БД для проверки пользователя
    // Пока что используем заглушку
    
    // Временная проверка (будет заменена на запрос к БД)
    const adminEmail = 'admin@autoteamvologda.ru';
    const adminPassword = 'admin123'; // В реальности будет хеш из БД
    
    if (email === adminEmail && password === adminPassword) {
      req.session.userId = 1;
      req.session.userEmail = email;
      req.session.userRole = 'admin';
      req.session.isAdmin = true;
      
      logger.info('Admin logged in', {
        email,
        ip: req.ip,
      });
      
      return res.json({
        success: true,
        message: 'Вход выполнен успешно',
        redirect: '/admin',
      });
    }
    
    logger.warn('Failed login attempt', {
      email,
      ip: req.ip,
    });
    
    return res.status(401).json({
      success: false,
      message: 'Неверный email или пароль',
    });
    
  } catch (error) {
    logger.error('Login error', {
      error: error.message,
      stack: error.stack,
    });
    
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера. Попробуйте позже.',
    });
  }
};

// Выход
exports.logout = (req, res) => {
  const userId = req.session.userId;
  
  req.session.destroy((err) => {
    if (err) {
      logger.error('Logout error', {
        error: err.message,
        userId,
      });
    } else {
      logger.info('Admin logged out', {
        userId,
      });
    }
    
    res.redirect('/admin/login');
  });
};

// Dashboard
exports.dashboard = (req, res) => {
  res.render('pages/admin/dashboard', {
    title: 'Панель управления | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};

// Список услуг
exports.servicesList = (req, res) => {
  res.render('pages/admin/services/list', {
    title: 'Управление услугами | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};

// Создание услуги
exports.serviceCreate = (req, res) => {
  res.render('pages/admin/services/create', {
    title: 'Создание услуги | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};

exports.serviceCreateSubmit = (req, res) => {
  // Здесь будет сохранение в БД
  res.json({
    success: true,
    message: 'Услуга успешно создана',
  });
};

// Редактирование услуги
exports.serviceEdit = (req, res) => {
  const { id } = req.params;
  
  res.render('pages/admin/services/edit', {
    title: 'Редактирование услуги | AutoTeamVologda',
    layout: 'layouts/admin',
    serviceId: id,
  });
};

exports.serviceEditSubmit = (req, res) => {
  // Здесь будет обновление в БД
  res.json({
    success: true,
    message: 'Услуга успешно обновлена',
  });
};

// Удаление услуги
exports.serviceDelete = (req, res) => {
  // Здесь будет удаление из БД
  res.json({
    success: true,
    message: 'Услуга успешно удалена',
  });
};

// Список заявок
exports.bookingsList = (req, res) => {
  res.render('pages/admin/bookings/list', {
    title: 'Заявки | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};

// Детали заявки
exports.bookingDetail = (req, res) => {
  const { id } = req.params;
  
  res.render('pages/admin/bookings/detail', {
    title: 'Заявка | AutoTeamVologda',
    layout: 'layouts/admin',
    bookingId: id,
  });
};

// Обновление статуса заявки
exports.bookingStatusUpdate = (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  
  // Здесь будет обновление статуса в БД
  res.json({
    success: true,
    message: 'Статус заявки обновлен',
  });
};

// Список галереи
exports.galleryList = (req, res) => {
  res.render('pages/admin/gallery/list', {
    title: 'Галерея | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};

// Загрузка изображения
exports.galleryUpload = (req, res) => {
  // Здесь будет обработка загрузки файла
  res.json({
    success: true,
    message: 'Изображение загружено',
  });
};

// Удаление изображения
exports.galleryDelete = (req, res) => {
  const { id } = req.params;
  
  // Здесь будет удаление из БД и файловой системы
  res.json({
    success: true,
    message: 'Изображение удалено',
  });
};

// Список отзывов
exports.reviewsList = (req, res) => {
  res.render('pages/admin/reviews/list', {
    title: 'Отзывы | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};

// Одобрение отзыва
exports.reviewApprove = (req, res) => {
  const { id } = req.params;
  
  // Здесь будет обновление статуса в БД
  res.json({
    success: true,
    message: 'Отзыв одобрен',
  });
};

// Отклонение отзыва
exports.reviewReject = (req, res) => {
  const { id } = req.params;
  
  // Здесь будет обновление статуса в БД
  res.json({
    success: true,
    message: 'Отзыв отклонен',
  });
};

// Настройки
exports.settings = (req, res) => {
  res.render('pages/admin/settings/index', {
    title: 'Настройки | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};

exports.settingsSubmit = (req, res) => {
  // Здесь будет сохранение настроек в БД
  res.json({
    success: true,
    message: 'Настройки сохранены',
  });
};

// Логи
exports.logs = (req, res) => {
  res.render('pages/admin/logs/index', {
    title: 'Логи действий | AutoTeamVologda',
    layout: 'layouts/admin',
  });
};