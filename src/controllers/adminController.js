// src/controllers/adminController.js
const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs').promises;
const { logger, securityLogger } = require('../utils/logger');
const config = require('../config/env');
const userService = require('../services/userService');
const db = require('../db/knex');

// ============================================
// АВТОРИЗАЦИЯ
// ============================================

/**
 * Страница входа в админ-панель
 */
exports.loginPage = (req, res) => {
  // Если уже авторизован - редиректим на дашборд
  if (req.session && req.session.isAdmin) {
    return res.redirect('/admin');
  }
  
  res.render('pages/admin/login', {
    title: 'Вход в админ-панель | AutoTeamVologda',
    layout: 'layouts/admin',
    csrfToken: res.locals.csrfToken,
  });
};

/**
 * Обработка формы входа
 */
exports.loginSubmit = async (req, res) => {
  const { email, password } = req.body;
  
  try {
    // Валидация входных данных
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email и пароль обязательны для заполнения',
      });
    }
    
    // Аутентификация через сервис
    const result = await userService.authenticate(email, password);
    
    if (!result.success) {
      securityLogger.warn('Failed admin login attempt', {
        email,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        error: result.error,
      });
      
      return res.status(401).json({
        success: false,
        message: result.error,
      });
    }
    
    const user = result.user;
    
    // Устанавливаем данные в сессию
    req.session.userId = user.id;
    req.session.userEmail = user.email;
    req.session.userName = user.name;
    req.session.userRole = user.role;
    req.session.isAdmin = user.role === 'admin';
    req.session.loginTime = Date.now();
    
    // Логируем успешный вход
    logger.info('Admin logged in successfully', {
      userId: user.id,
      email: user.email,
      role: user.role,
      ip: req.ip,
    });
    
    // Записываем в admin_logs
    await db('admin_logs').insert({
      user_id: user.id,
      action: 'login',
      target_type: 'auth',
      ip_address: req.ip,
      user_agent: req.get('User-Agent'),
    });
    
    return res.json({
      success: true,
      message: 'Вход выполнен успешно',
      redirect: '/admin',
    });
    
  } catch (error) {
    logger.error('Login error', {
      error: error.message,
      stack: error.stack,
      email,
    });
    
    res.status(500).json({
      success: false,
      message: 'Ошибка сервера. Попробуйте позже.',
    });
  }
};

/**
 * Выход из системы
 */
exports.logout = (req, res) => {
  const userId = req.session?.userId;
  const userEmail = req.session?.userEmail;
  
  req.session.destroy(async (err) => {
    if (err) {
      logger.error('Logout error', {
        error: err.message,
        userId,
      });
    } else {
      logger.info('Admin logged out', { userId, userEmail });
      
      // Записываем в логи
      if (userId) {
        await db('admin_logs').insert({
          user_id: userId,
          action: 'logout',
          target_type: 'auth',
          ip_address: req.ip,
          user_agent: req.get('User-Agent'),
        });
      }
    }
    
    res.clearCookie(config.session.name);
    res.redirect('/admin/login');
  });
};

// ============================================
// DASHBOARD (ГЛАВНАЯ ПАНЕЛЬ)
// ============================================
exports.dashboard = async (req, res) => {
  try {
    // 1. Счетчик новых заявок (статус 'new')
    const newBookingsCount = await db('bookings')
      .where('status', 'new')
      .count('id as count')
      .first();

    // 2. Счетчик заявок в работе/подтвержденных (статус 'confirmed' или 'contacted')
    const inProgressCount = await db('bookings')
      .whereIn('status', ['confirmed', 'contacted'])
      .count('id as count')
      .first();

    // 3. Счетчик завершенных заявок в этом месяце
    const completedThisMonthCount = await db('bookings')
      .where('status', 'completed')
      .whereRaw('EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE)')
      .whereRaw('EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)')
      .count('id as count')
      .first();

    // 4. Счетчик отзывов на модерации
    const pendingReviewsCount = await db('reviews')
      .where('is_published', false)
      .count('id as count')
      .first();

    // 5. Последние 5 заявок с названиями услуг
    const recentBookings = await db('bookings')
      .leftJoin('services', 'bookings.service_id', 'services.id')
      .select(
        'bookings.id',
        'bookings.customer_name',
        'bookings.phone',
        'bookings.status',
        'bookings.created_at',
        'services.title as service_title'
      )
      .orderBy('bookings.created_at', 'desc')
      .limit(5);

    res.render('admin/dashboard', {
      title: 'Дашборд',
      breadcrumb: 'Дашборд',
      currentPath: '/admin',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      stats: {
        newBookings: parseInt(newBookingsCount.count) || 0,
        inProgress: parseInt(inProgressCount.count) || 0,
        completedThisMonth: parseInt(completedThisMonthCount.count) || 0,
        pendingReviews: parseInt(pendingReviewsCount.count) || 0,
      },
      recentBookings: recentBookings || [],
    });
  } catch (error) {
    logger.error('Error loading admin dashboard', {
      error: error.message,
      stack: error.stack,
    });
    
    // Fallback на случай ошибки БД
    res.render('admin/dashboard', {
      title: 'Дашборд',
      breadcrumb: 'Дашборд',
      currentPath: '/admin',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      stats: { newBookings: 0, inProgress: 0, completedThisMonth: 0, pendingReviews: 0 },
      recentBookings: [],
    });
  }
};

// ============================================
// УПРАВЛЕНИЕ УСЛУГАМИ (Services CRUD)
// ============================================

/**
 * Список всех услуг
 */
exports.servicesList = async (req, res) => {
  try {
    const services = await db('services')
      .select(
        'services.*',
        db.raw('COUNT(service_prices.id) as prices_count'),
        db.raw('MIN(service_prices.price_min) as min_price'),
        db.raw('MAX(COALESCE(service_prices.price_max, service_prices.price_min)) as max_price')
      )
      .leftJoin('service_prices', 'services.id', 'service_prices.service_id')
      .groupBy('services.id')
      .orderBy('services.sort_order', 'asc');
    
    res.render('pages/admin/services/list', {
      title: 'Управление услугами | AutoTeamVologda',
      layout: 'layouts/admin',
      services,
    });
    
  } catch (error) {
    logger.error('Services list error', { error: error.message });
    res.render('pages/admin/services/list', {
      title: 'Управление услугами | AutoTeamVologda',
      layout: 'layouts/admin',
      services: [],
      error: 'Ошибка загрузки списка услуг',
    });
  }
};

/**
 * Форма создания услуги
 */
exports.serviceCreate = (req, res) => {
  res.render('pages/admin/services/form', {
    title: 'Создание услуги | AutoTeamVologda',
    layout: 'layouts/admin',
    service: null,
    mode: 'create',
    csrfToken: res.locals.csrfToken,
  });
};

/**
 * Обработка создания услуги
 */
exports.serviceCreateSubmit = async (req, res) => {
  const {
    title,
    slug,
    short_description,
    full_description,
    seo_title,
    seo_description,
    configurator_label,
    configurator_price,
    sort_order,
  } = req.body;
  
  try {
    // Валидация
    if (!title || !slug) {
      return res.status(400).json({
        success: false,
        message: 'Название и slug обязательны',
      });
    }
    
    // Проверяем уникальность slug
    const existingSlug = await db('services').where({ slug }).first();
    if (existingSlug) {
      return res.status(400).json({
        success: false,
        message: 'Услуга с таким slug уже существует',
      });
    }
    
    // Создаем услугу
    const [newService] = await db('services')
      .insert({
        title,
        slug: slug.toLowerCase().trim(),
        short_description,
        full_description,
        seo_title: seo_title || title,
        seo_description,
        configurator_label,
        configurator_price: configurator_price ? parseInt(configurator_price) : null,
        sort_order: sort_order ? parseInt(sort_order) : 0,
        is_active: true,
      })
      .returning('*');
    
    // Логируем действие
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'service_created',
      target_type: 'service',
      target_id: newService.id,
      ip_address: req.ip,
    });
    
    logger.info('Service created', {
      userId: req.session.userId,
      serviceId: newService.id,
      title,
    });
    
    res.json({
      success: true,
      message: 'Услуга успешно создана',
      redirect: '/admin/services',
    });
    
  } catch (error) {
    logger.error('Service create error', {
      error: error.message,
      stack: error.stack,
    });
    
    res.status(500).json({
      success: false,
      message: 'Ошибка при создании услуги',
    });
  }
};

/**
 * Форма редактирования услуги
 */
exports.serviceEdit = async (req, res) => {
  const { id } = req.params;
  
  try {
    const service = await db('services').where({ id }).first();
    
    if (!service) {
      return res.status(404).render('pages/errors/404', {
        title: 'Услуга не найдена',
      });
    }
    
    // Получаем прайс-лист услуги
    const prices = await db('service_prices')
      .where({ service_id: id })
      .orderBy('sort_order', 'asc');
    
    res.render('pages/admin/services/form', {
      title: `Редактирование: ${service.title} | AutoTeamVologda`,
      layout: 'layouts/admin',
      service,
      prices,
      mode: 'edit',
      csrfToken: res.locals.csrfToken,
    });
    
  } catch (error) {
    logger.error('Service edit error', { error: error.message });
    res.redirect('/admin/services');
  }
};

/**
 * Обработка обновления услуги
 */
exports.serviceEditSubmit = async (req, res) => {
  const { id } = req.params;
  const {
    title,
    slug,
    short_description,
    full_description,
    seo_title,
    seo_description,
    configurator_label,
    configurator_price,
    sort_order,
    is_active,
  } = req.body;
  
  try {
    // Проверяем существование услуги
    const existing = await db('services').where({ id }).first();
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Услуга не найдена',
      });
    }
    
    // Проверяем уникальность slug (если изменился)
    if (slug !== existing.slug) {
      const slugExists = await db('services')
        .where({ slug })
        .whereNot({ id })
        .first();
      
      if (slugExists) {
        return res.status(400).json({
          success: false,
          message: 'Услуга с таким slug уже существует',
        });
      }
    }
    
    // Обновляем услугу
    await db('services').where({ id }).update({
      title,
      slug: slug.toLowerCase().trim(),
      short_description,
      full_description,
      seo_title: seo_title || title,
      seo_description,
      configurator_label,
      configurator_price: configurator_price ? parseInt(configurator_price) : null,
      sort_order: sort_order ? parseInt(sort_order) : 0,
      is_active: is_active === 'on' || is_active === true,
      updated_at: new Date(),
    });
    
    // Логируем
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'service_updated',
      target_type: 'service',
      target_id: parseInt(id),
      ip_address: req.ip,
    });
    
    logger.info('Service updated', {
      userId: req.session.userId,
      serviceId: id,
      title,
    });
    
    res.json({
      success: true,
      message: 'Услуга успешно обновлена',
      redirect: '/admin/services',
    });
    
  } catch (error) {
    logger.error('Service update error', {
      error: error.message,
      stack: error.stack,
    });
    
    res.status(500).json({
      success: false,
      message: 'Ошибка при обновлении услуги',
    });
  }
};

/**
 * Удаление услуги (soft delete)
 */
exports.serviceDelete = async (req, res) => {
  const { id } = req.params;
  
  try {
    const service = await db('services').where({ id }).first();
    
    if (!service) {
      return res.status(404).json({
        success: false,
        message: 'Услуга не найдена',
      });
    }
    
    // Soft delete - помечаем как неактивную
    await db('services').where({ id }).update({
      is_active: false,
      updated_at: new Date(),
    });
    
    // Логируем
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'service_deleted',
      target_type: 'service',
      target_id: parseInt(id),
      ip_address: req.ip,
    });
    
    logger.info('Service deleted (soft)', {
      userId: req.session.userId,
      serviceId: id,
      title: service.title,
    });
    
    res.json({
      success: true,
      message: 'Услуга успешно удалена',
    });
    
  } catch (error) {
    logger.error('Service delete error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при удалении услуги',
    });
  }
};

/**
 * Сохранение прайс-листа услуги (AJAX)
 */
exports.saveServicePrices = async (req, res) => {
  const { id } = req.params;
  const { prices } = req.body; // Массив { work_name, price_min, price_max, sort_order }
  
  const trx = await db.transaction();
  
  try {
    // Удаляем старый прайс
    await trx('service_prices').where({ service_id: id }).del();
    
    // Вставляем новый
    if (prices && Array.isArray(prices) && prices.length > 0) {
      const pricesToInsert = prices
        .filter(p => p.work_name && p.work_name.trim())
        .map((p, index) => ({
          service_id: parseInt(id),
          work_name: p.work_name.trim(),
          price_min: parseInt(p.price_min) || 0,
          price_max: p.price_max ? parseInt(p.price_max) : null,
          sort_order: p.sort_order || index,
        }));
      
      if (pricesToInsert.length > 0) {
        await trx('service_prices').insert(pricesToInsert);
      }
    }
    
    await trx.commit();
    
    logger.info('Service prices updated', {
      userId: req.session.userId,
      serviceId: id,
      pricesCount: prices?.length || 0,
    });
    
    res.json({
      success: true,
      message: 'Прайс-лист сохранен',
    });
    
  } catch (error) {
    await trx.rollback();
    logger.error('Save prices error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при сохранении прайс-листа',
    });
  }
};

// ============================================
// УПРАВЛЕНИЕ ЗАЯВКАМИ (CRM)
// ============================================

/**
 * Список заявок (с фильтрацией и пагинацией)
 */
exports.bookingsList = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const status = req.query.status || 'all';
    const search = req.query.search || '';
    
    // Базовый запрос
    let query = db('bookings')
      .select('bookings.*', 'services.title as service_title')
      .leftJoin('services', 'bookings.service_id', 'services.id');
    
    // Фильтр по статусу
    if (status !== 'all') {
      query = query.where('bookings.status', status);
    }
    
    // Поиск
    if (search) {
      query = query.where(function() {
        this.whereILike('bookings.customer_name', `%${search}%`)
          .orWhereILike('bookings.phone', `%${search}%`)
          .orWhereILike('bookings.car_model', `%${search}%`);
      });
    }
    
    // Общее количество для пагинации
    const countQuery = query.clone().clearSelect().clearOrder().count('bookings.id as count').first();
    
    // Получаем заявки
    const bookings = await query
      .orderBy('bookings.created_at', 'desc')
      .limit(limit)
      .offset(offset);
    
    const { count } = await countQuery;
    const totalPages = Math.ceil(count / limit);
    
    // Статистика по статусам (для табов)
    const statusStats = await db('bookings')
      .select('status')
      .count('id as count')
      .groupBy('status');
    
    const stats = {
      all: statusStats.reduce((sum, s) => sum + parseInt(s.count), 0),
      new: statusStats.find(s => s.status === 'new')?.count || 0,
      contacted: statusStats.find(s => s.status === 'contacted')?.count || 0,
      confirmed: statusStats.find(s => s.status === 'confirmed')?.count || 0,
      completed: statusStats.find(s => s.status === 'completed')?.count || 0,
      cancelled: statusStats.find(s => s.status === 'cancelled')?.count || 0,
    };
    
    res.render('pages/admin/bookings/list', {
      title: 'Заявки | AutoTeamVologda',
      layout: 'layouts/admin',
      bookings,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: parseInt(count),
        limit,
      },
      filters: {
        status,
        search,
      },
      stats,
    });
    
  } catch (error) {
    logger.error('Bookings list error', { error: error.message });
    res.render('pages/admin/bookings/list', {
      title: 'Заявки | AutoTeamVologda',
      layout: 'layouts/admin',
      bookings: [],
      error: 'Ошибка загрузки заявок',
    });
  }
};

/**
 * Детали заявки
 */
exports.bookingDetail = async (req, res) => {
  const { id } = req.params;
  
  try {
    const booking = await db('bookings')
      .select('bookings.*', 'services.title as service_title')
      .leftJoin('services', 'bookings.service_id', 'services.id')
      .where('bookings.id', id)
      .first();
    
    if (!booking) {
      return res.status(404).render('pages/errors/404', {
        title: 'Заявка не найдена',
      });
    }
    
    // Получаем историю изменений (из admin_logs)
    const history = await db('admin_logs')
      .select('admin_logs.*', 'users.name as user_name')
      .leftJoin('users', 'admin_logs.user_id', 'users.id')
      .where({
        target_type: 'booking',
        target_id: parseInt(id),
      })
      .orderBy('admin_logs.created_at', 'desc');
    
    res.render('pages/admin/bookings/detail', {
      title: `Заявка #${id} | AutoTeamVologda`,
      layout: 'layouts/admin',
      booking,
      history,
      csrfToken: res.locals.csrfToken,
    });
    
  } catch (error) {
    logger.error('Booking detail error', { error: error.message });
    res.redirect('/admin/bookings');
  }
};

/**
 * Обновление статуса заявки
 */
exports.bookingStatusUpdate = async (req, res) => {
  const { id } = req.params;
  const { status, admin_comment } = req.body;
  
  const validStatuses = ['new', 'contacted', 'confirmed', 'completed', 'cancelled'];
  
  if (!validStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Недопустимый статус',
    });
  }
  
  try {
    const booking = await db('bookings').where({ id }).first();
    
    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Заявка не найдена',
      });
    }
    
    const oldStatus = booking.status;
    
    // Обновляем статус
    await db('bookings').where({ id }).update({
      status,
      admin_comment: admin_comment || booking.admin_comment,
      updated_at: new Date(),
    });
    
    // Логируем изменение статуса
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'booking_status_changed',
      target_type: 'booking',
      target_id: parseInt(id),
      ip_address: req.ip,
    });
    
    logger.info('Booking status changed', {
      userId: req.session.userId,
      bookingId: id,
      oldStatus,
      newStatus: status,
    });
    
    res.json({
      success: true,
      message: `Статус изменен на "${status}"`,
    });
    
  } catch (error) {
    logger.error('Booking status update error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при обновлении статуса',
    });
  }
};

/**
 * Экспорт заявок в CSV
 */
exports.bookingsExport = async (req, res) => {
  try {
    const status = req.query.status || 'all';
    
    let query = db('bookings')
      .select(
        'bookings.id',
        'bookings.customer_name',
        'bookings.phone',
        'bookings.email',
        'bookings.car_model',
        'bookings.desired_date',
        'bookings.desired_time_slot',
        'bookings.comment',
        'bookings.status',
        'bookings.source',
        'bookings.created_at',
        'services.title as service_title'
      )
      .leftJoin('services', 'bookings.service_id', 'services.id');
    
    if (status !== 'all') {
      query = query.where('bookings.status', status);
    }
    
    const bookings = await query.orderBy('bookings.created_at', 'desc');
    
    // Формируем CSV
    const headers = [
      'ID', 'Имя', 'Телефон', 'Email', 'Автомобиль', 'Услуга',
      'Желаемая дата', 'Время', 'Комментарий', 'Статус', 'Источник', 'Дата создания'
    ];
    
    const rows = bookings.map(b => [
      b.id,
      b.customer_name,
      b.phone,
      b.email || '',
      b.car_model || '',
      b.service_title || '',
      b.desired_date || '',
      b.desired_time_slot || '',
      (b.comment || '').replace(/"/g, '""'),
      b.status,
      b.source,
      new Date(b.created_at).toLocaleString('ru-RU'),
    ]);
    
    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    // Отправляем файл
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bookings_${new Date().toISOString().split('T')[0]}.csv"`);
    res.send('\ufeff' + csv); // BOM для корректного отображения кириллицы в Excel
    
    logger.info('Bookings exported', {
      userId: req.session.userId,
      count: bookings.length,
      status,
    });
    
  } catch (error) {
    logger.error('Bookings export error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при экспорте',
    });
  }
};

// ============================================
// УПРАВЛЕНИЕ ГАЛЕРЕЕЙ
// ============================================

/**
 * Список работ в галерее
 */
exports.galleryList = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    
    const [gallery, countResult] = await Promise.all([
      db('gallery')
        .select(
          'gallery.*',
          'services.title as service_title',
          db.raw('COUNT(gallery_images.id) as images_count')
        )
        .leftJoin('services', 'gallery.service_id', 'services.id')
        .leftJoin('gallery_images', 'gallery.id', 'gallery_images.gallery_id')
        .groupBy('gallery.id', 'services.title')
        .orderBy('gallery.created_at', 'desc')
        .limit(limit)
        .offset(offset),
      
      db('gallery').count('id as count').first(),
    ]);
    
    const totalPages = Math.ceil(parseInt(countResult.count) / limit);
    
    // Для каждой работы получаем превью (первое фото)
    for (const item of gallery) {
      const firstImage = await db('gallery_images')
        .where({ gallery_id: item.id })
        .orderBy('sort_order', 'asc')
        .first();
      item.preview_image = firstImage?.image_url || null;
    }
    
    // Список услуг для фильтра
    const services = await db('services')
      .where({ is_active: true })
      .orderBy('title', 'asc');
    
    res.render('pages/admin/gallery/list', {
      title: 'Галерея | AutoTeamVologda',
      layout: 'layouts/admin',
      gallery,
      services,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: parseInt(countResult.count),
      },
    });
    
  } catch (error) {
    logger.error('Gallery list error', { error: error.message });
    res.render('pages/admin/gallery/list', {
      title: 'Галерея | AutoTeamVologda',
      layout: 'layouts/admin',
      gallery: [],
      error: 'Ошибка загрузки галереи',
    });
  }
};

/**
 * Загрузка работы в галерею (обработка через multer + sharp будет в middleware)
 */
exports.galleryUpload = async (req, res) => {
  const { title, description, service_id, duration_days } = req.body;
  
  // Файлы должны быть в req.files (от multer)
  const files = req.files || [];
  
  if (!title || files.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Название и хотя бы одно фото обязательны',
    });
  }
  
  const trx = await db.transaction();
  
  try {
    // Генерируем slug из заголовка
    const slug = title
      .toLowerCase()
      .replace(/[^a-zа-я0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .substring(0, 100) + '-' + Date.now().toString(36);
    
    // Создаем запись в gallery
    const [newGallery] = await trx('gallery')
      .insert({
        title,
        slug,
        description,
        service_id: service_id ? parseInt(service_id) : null,
        duration_days: duration_days ? parseInt(duration_days) : null,
        is_published: true,
      })
      .returning('*');
    
    // Добавляем изображения
    if (files.length > 0) {
      const images = files.map((file, index) => ({
        gallery_id: newGallery.id,
        image_url: `/uploads/gallery/${file.filename}`,
        image_type: index === 0 ? 'before' : (index === 1 ? 'after' : 'single'),
        alt_text: `${title} - ${index === 0 ? 'До' : (index === 1 ? 'После' : 'Фото')}`,
        sort_order: index,
      }));
      
      await trx('gallery_images').insert(images);
    }
    
    await trx.commit();
    
    // Логируем
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'gallery_created',
      target_type: 'gallery',
      target_id: newGallery.id,
      ip_address: req.ip,
    });
    
    logger.info('Gallery item created', {
      userId: req.session.userId,
      galleryId: newGallery.id,
      title,
      filesCount: files.length,
    });
    
    res.json({
      success: true,
      message: 'Работа успешно добавлена в галерею',
      data: newGallery,
    });
    
  } catch (error) {
    await trx.rollback();
    logger.error('Gallery upload error', {
      error: error.message,
      stack: error.stack,
    });
    
    // Удаляем загруженные файлы при ошибке
    for (const file of files) {
      try {
        await fs.unlink(file.path);
      } catch (e) {
        // Игнорируем ошибки удаления
      }
    }
    
    res.status(500).json({
      success: false,
      message: 'Ошибка при загрузке работы',
    });
  }
};

/**
 * Удаление работы из галереи
 */
exports.galleryDelete = async (req, res) => {
  const { id } = req.params;
  
  try {
    const gallery = await db('gallery').where({ id }).first();
    
    if (!gallery) {
      return res.status(404).json({
        success: false,
        message: 'Работа не найдена',
      });
    }
    
    // Получаем все изображения для удаления файлов
    const images = await db('gallery_images').where({ gallery_id: id });
    
    // Удаляем из БД (каскадно удалятся и gallery_images)
    await db('gallery').where({ id }).del();
    
    // Удаляем файлы изображений
    for (const img of images) {
      try {
        const filePath = path.join(__dirname, '../../public', img.image_url);
        await fs.unlink(filePath);
        
        // Также удаляем версии (thumbnail, web, full) если есть
        const dir = path.dirname(filePath);
        const ext = path.extname(filePath);
        const base = path.basename(filePath, ext);
        
        for (const size of ['thumbnail', 'web', 'full']) {
          try {
            await fs.unlink(path.join(dir, `${base}_${size}${ext}`));
          } catch (e) {
            // Файл может не существовать
          }
        }
      } catch (e) {
        logger.warn('Failed to delete image file', {
          file: img.image_url,
          error: e.message,
        });
      }
    }
    
    // Логируем
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'gallery_deleted',
      target_type: 'gallery',
      target_id: parseInt(id),
      ip_address: req.ip,
    });
    
    logger.info('Gallery item deleted', {
      userId: req.session.userId,
      galleryId: id,
      title: gallery.title,
    });
    
    res.json({
      success: true,
      message: 'Работа удалена из галереи',
    });
    
  } catch (error) {
    logger.error('Gallery delete error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при удалении',
    });
  }
};

// ============================================
// УПРАВЛЕНИЕ ОТЗЫВАМИ
// ============================================

/**
 * Список отзывов
 */
exports.reviewsList = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    const filter = req.query.filter || 'all'; // all, published, pending
    
    let query = db('reviews')
      .select('reviews.*', 'services.title as service_title')
      .leftJoin('services', 'reviews.service_id', 'services.id');
    
    if (filter === 'published') {
      query = query.where({ is_published: true });
    } else if (filter === 'pending') {
      query = query.where({ is_published: false });
    }
    
    const [reviews, countResult] = await Promise.all([
      query.orderBy('reviews.created_at', 'desc').limit(limit).offset(offset),
      query.clone().clearSelect().clearOrder().count('reviews.id as count').first(),
    ]);
    
    const totalPages = Math.ceil(parseInt(countResult.count) / limit);
    
    // Статистика
    const [publishedCount, pendingCount] = await Promise.all([
      db('reviews').where({ is_published: true }).count('id as count').first(),
      db('reviews').where({ is_published: false }).count('id as count').first(),
    ]);
    
    res.render('pages/admin/reviews/list', {
      title: 'Отзывы | AutoTeamVologda',
      layout: 'layouts/admin',
      reviews,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: parseInt(countResult.count),
      },
      filters: {
        filter,
      },
      stats: {
        published: parseInt(publishedCount.count),
        pending: parseInt(pendingCount.count),
      },
    });
    
  } catch (error) {
    logger.error('Reviews list error', { error: error.message });
    res.render('pages/admin/reviews/list', {
      title: 'Отзывы | AutoTeamVologda',
      layout: 'layouts/admin',
      reviews: [],
      error: 'Ошибка загрузки отзывов',
    });
  }
};

/**
 * Одобрение отзыва (публикация)
 */
exports.reviewApprove = async (req, res) => {
  const { id } = req.params;
  
  try {
    const review = await db('reviews').where({ id }).first();
    
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Отзыв не найден',
      });
    }
    
    await db('reviews').where({ id }).update({
      is_published: true,
      updated_at: new Date(),
    });
    
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'review_approved',
      target_type: 'review',
      target_id: parseInt(id),
      ip_address: req.ip,
    });
    
    logger.info('Review approved', {
      userId: req.session.userId,
      reviewId: id,
    });
    
    res.json({
      success: true,
      message: 'Отзыв опубликован',
    });
    
  } catch (error) {
    logger.error('Review approve error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при публикации',
    });
  }
};

/**
 * Отклонение отзыва
 */
exports.reviewReject = async (req, res) => {
  const { id } = req.params;
  
  try {
    await db('reviews').where({ id }).update({
      is_published: false,
      updated_at: new Date(),
    });
    
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'review_rejected',
      target_type: 'review',
      target_id: parseInt(id),
      ip_address: req.ip,
    });
    
    res.json({
      success: true,
      message: 'Отзыв скрыт',
    });
    
  } catch (error) {
    logger.error('Review reject error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка',
    });
  }
};

/**
 * Ответ на отзыв
 */
exports.reviewReply = async (req, res) => {
  const { id } = req.params;
  const { admin_reply } = req.body;
  
  if (!admin_reply || admin_reply.trim().length < 3) {
    return res.status(400).json({
      success: false,
      message: 'Ответ должен содержать минимум 3 символа',
    });
  }
  
  try {
    await db('reviews').where({ id }).update({
      admin_reply: admin_reply.trim(),
      updated_at: new Date(),
    });
    
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'review_replied',
      target_type: 'review',
      target_id: parseInt(id),
      ip_address: req.ip,
    });
    
    logger.info('Review replied', {
      userId: req.session.userId,
      reviewId: id,
    });
    
    res.json({
      success: true,
      message: 'Ответ сохранен',
    });
    
  } catch (error) {
    logger.error('Review reply error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при сохранении ответа',
    });
  }
};

/**
 * Удаление отзыва
 */
exports.reviewDelete = async (req, res) => {
  const { id } = req.params;
  
  try {
    await db('reviews').where({ id }).del();
    
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'review_deleted',
      target_type: 'review',
      target_id: parseInt(id),
      ip_address: req.ip,
    });
    
    res.json({
      success: true,
      message: 'Отзыв удален',
    });
    
  } catch (error) {
    logger.error('Review delete error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при удалении',
    });
  }
};

// ============================================
// НАСТРОЙКИ САЙТА
// ============================================

/**
 * Страница настроек
 */
exports.settings = async (req, res) => {
  try {
    // Получаем все настройки из БД
    const settingsRows = await db('settings').select('*');
    
    // Преобразуем в объект { key: value }
    const settings = {};
    for (const row of settingsRows) {
      if (row.type === 'json') {
        try {
          settings[row.key] = JSON.parse(row.value);
        } catch (e) {
          settings[row.key] = row.value;
        }
      } else if (row.type === 'boolean') {
        settings[row.key] = row.value === 'true';
      } else if (row.type === 'number') {
        settings[row.key] = parseFloat(row.value);
      } else {
        settings[row.key] = row.value;
      }
    }
    
    res.render('pages/admin/settings/index', {
      title: 'Настройки | AutoTeamVologda',
      layout: 'layouts/admin',
      settings,
      csrfToken: res.locals.csrfToken,
    });
    
  } catch (error) {
    logger.error('Settings page error', { error: error.message });
    res.render('pages/admin/settings/index', {
      title: 'Настройки | AutoTeamVologda',
      layout: 'layouts/admin',
      settings: {},
      error: 'Ошибка загрузки настроек',
    });
  }
};

/**
 * Сохранение настроек
 */
exports.settingsSubmit = async (req, res) => {
  const settings = req.body;
  
  const trx = await db.transaction();
  
  try {
    for (const [key, value] of Object.entries(settings)) {
      // Определяем тип значения
      let type = 'string';
      let dbValue = value;
      
      if (typeof value === 'boolean') {
        type = 'boolean';
        dbValue = value.toString();
      } else if (typeof value === 'number') {
        type = 'number';
        dbValue = value.toString();
      } else if (typeof value === 'object') {
        type = 'json';
        dbValue = JSON.stringify(value);
      }
      
      // Upsert (insert or update)
      const existing = await trx('settings').where({ key }).first();
      
      if (existing) {
        await trx('settings').where({ key }).update({
          value: dbValue,
          type,
          updated_at: new Date(),
        });
      } else {
        await trx('settings').insert({
          key,
          value: dbValue,
          type,
        });
      }
    }
    
    await trx.commit();
    
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'settings_updated',
      target_type: 'settings',
      ip_address: req.ip,
    });
    
    logger.info('Settings updated', {
      userId: req.session.userId,
      keys: Object.keys(settings),
    });
    
    res.json({
      success: true,
      message: 'Настройки сохранены',
    });
    
  } catch (error) {
    await trx.rollback();
    logger.error('Settings save error', { error: error.message });
    res.status(500).json({
      success: false,
      message: 'Ошибка при сохранении настроек',
    });
  }
};

// ============================================
// ЛОГИ ДЕЙСТВИЙ
// ============================================

/**
 * Просмотр логов действий
 */
exports.logs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 50;
    const offset = (page - 1) * limit;
    
    const [logs, countResult] = await Promise.all([
      db('admin_logs')
        .select(
          'admin_logs.*',
          'users.name as user_name',
          'users.email as user_email'
        )
        .leftJoin('users', 'admin_logs.user_id', 'users.id')
        .orderBy('admin_logs.created_at', 'desc')
        .limit(limit)
        .offset(offset),
      
      db('admin_logs').count('id as count').first(),
    ]);
    
    const totalPages = Math.ceil(parseInt(countResult.count) / limit);
    
    res.render('pages/admin/logs/index', {
      title: 'Логи действий | AutoTeamVologda',
      layout: 'layouts/admin',
      logs,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: parseInt(countResult.count),
      },
    });
    
  } catch (error) {
    logger.error('Logs page error', { error: error.message });
    res.render('pages/admin/logs/index', {
      title: 'Логи действий | AutoTeamVologda',
      layout: 'layouts/admin',
      logs: [],
      error: 'Ошибка загрузки логов',
    });
  }
};