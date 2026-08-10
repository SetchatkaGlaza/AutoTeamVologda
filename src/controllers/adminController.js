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
// ВСПОМОГАТЕЛЬНАЯ ФУНКЦИЯ: ТРАНСЛИТЕРАЦИЯ ДЛЯ SLUG
// ============================================
const translit = (str) => {
  const ru = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh',
    'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
    'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'c',
    'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
  };
  return str.toLowerCase().split('').map(char => ru[char] || char).join('').replace(/[^a-z0-9\-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
};

// ============================================
// СПИСОК УСЛУГ
// ============================================
exports.getServices = async (req, res) => {
  try {
    const services = await db('services').orderBy('sort_order', 'asc').orderBy('id', 'desc');
    
    res.render('admin/services/index', {
      title: 'Услуги',
      breadcrumb: 'Услуги',
      currentPath: '/admin/services',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      services: services || [],
      success: req.query.success || null,
      error: req.query.error || null,
      csrfToken: res.locals.csrfToken || '',
    });
  } catch (error) {
    logger.error('Error loading services', { error: error.message });
    res.render('admin/services/index', {
      title: 'Услуги', breadcrumb: 'Услуги', currentPath: '/admin/services',
      userName: req.session.user?.username || 'Администратор', userRole: req.session.user?.role || 'admin',
      services: [], success: null, error: 'server_error', csrfToken: res.locals.csrfToken || '',
    });
  }
};

// ============================================
// ФОРМА СОЗДАНИЯ / РЕДАКТИРОВАНИЯ
// ============================================
exports.getServiceForm = async (req, res) => {
  try {
    const serviceId = req.params.id;
    let service = null;
    
    if (serviceId) {
      service = await db('services').where({ id: serviceId }).first();
      if (!service) {
        return res.redirect('/admin/services?error=not_found');
      }
    }

    res.render('admin/services/form', {
      title: serviceId ? 'Редактировать услугу' : 'Новая услуга',
      breadcrumb: serviceId ? `Редактирование: ${service.title}` : 'Новая услуга',
      currentPath: '/admin/services',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      service: service || {},
      isEdit: !!serviceId,
      csrfToken: res.locals.csrfToken || '',
    });
  } catch (error) {
    logger.error('Error loading service form', { error: error.message });
    res.redirect('/admin/services?error=server_error');
  }
};

// ============================================
// СОЗДАНИЕ УСЛУГИ
// ============================================
exports.createService = async (req, res) => {
  try {
    const { title, slug, short_description, full_description, price, sort_order, is_active } = req.body;
    
    if (!title || !title.trim()) {
      return res.status(400).send('Название обязательно');
    }

    const finalSlug = slug && slug.trim() ? translit(slug.trim()) : translit(title.trim());
    // Нормализуем значение is_active (чекбокс приходит как 'on' или '1', или undefined)
    const isActive = is_active === 'on' || is_active === '1' || is_active === true;

    await db('services').insert({
      title: title.trim(),
      slug: finalSlug,
      short_description: short_description ? short_description.trim() : '',
      full_description: full_description ? full_description.trim() : '',
      price: price ? parseFloat(price) : 0,
      sort_order: sort_order ? parseInt(sort_order) : 0,
      is_active: isActive,
      created_at: new Date(),
      updated_at: new Date(),
    });

    res.redirect('/admin/services?success=created');
  } catch (error) {
    logger.error('Error creating service', { error: error.message });
    res.redirect('/admin/services?error=creation_failed');
  }
};

// ============================================
// ОБНОВЛЕНИЕ УСЛУГИ
// ============================================
exports.updateService = async (req, res) => {
  try {
    const serviceId = req.params.id; // Явно извлекаем ID из параметров маршрута
    if (!serviceId) {
      return res.status(400).send('ID услуги не указан');
    }

    const { title, slug, short_description, full_description, price, sort_order, is_active } = req.body;
    
    if (!title || !title.trim()) {
      return res.status(400).send('Название обязательно');
    }

    const finalSlug = slug && slug.trim() ? translit(slug.trim()) : translit(title.trim());
    const isActive = is_active === 'on' || is_active === '1' || is_active === true;

    await db('services').where({ id: serviceId }).update({
      title: title.trim(),
      slug: finalSlug,
      short_description: short_description ? short_description.trim() : '',
      full_description: full_description ? full_description.trim() : '',
      price: price ? parseFloat(price) : 0,
      sort_order: sort_order ? parseInt(sort_order) : 0,
      is_active: isActive,
      updated_at: new Date(),
    });

    res.redirect('/admin/services?success=updated');
  } catch (error) {
    logger.error('Error updating service', { error: error.message });
    res.redirect(`/admin/services/${req.params.id}/edit?error=update_failed`);
  }
};

// ============================================
// УДАЛЕНИЕ УСЛУГИ
// ============================================
exports.deleteService = async (req, res) => {
  try {
    const serviceId = req.params.id;
    if (!serviceId) {
      return res.status(400).send('ID услуги не указан');
    }
    
    await db('services').where({ id: serviceId }).del();
    res.redirect('/admin/services?success=deleted');
  } catch (error) {
    logger.error('Error deleting service', { error: error.message });
    res.redirect('/admin/services?error=deletion_failed');
  }
};

// ============================================
// СПИСОК ЗАЯВОК (CRM)
// ============================================
exports.getBookings = async (req, res) => {
  try {
    const statusFilter = req.query.status || 'all';
    
    let query = db('bookings')
      .leftJoin('services', 'bookings.service_id', 'services.id')
      .select(
        'bookings.id',
        'bookings.customer_name',
        'bookings.phone',
        'bookings.car_model',
        'bookings.status',
        'bookings.created_at',
        'services.title as service_title'
      )
      .orderBy('bookings.created_at', 'desc');

    if (statusFilter !== 'all') {
      query = query.where('bookings.status', statusFilter);
    }

    const bookings = await query;

    res.render('admin/bookings/index', {
      title: 'Заявки (CRM)',
      breadcrumb: 'Заявки',
      currentPath: '/admin/bookings',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      bookings: bookings || [],
      currentStatus: statusFilter,
      success: req.query.success || null,
      error: req.query.error || null,
      csrfToken: res.locals.csrfToken || '',
    });
  } catch (error) {
    logger.error('Error loading bookings', { error: error.message });
    res.render('admin/bookings/index', {
      title: 'Заявки (CRM)', breadcrumb: 'Заявки', currentPath: '/admin/bookings',
      userName: req.session.user?.username || 'Администратор', userRole: req.session.user?.role || 'admin',
      bookings: [], currentStatus: 'all', success: null, error: 'server_error', csrfToken: res.locals.csrfToken || '',
    });
  }
};

// ============================================
// ОБНОВЛЕНИЕ СТАТУСА ЗАЯВКИ
// ============================================
exports.updateBookingStatus = async (req, res) => {
  try {
    const bookingId = req.params.id;
    const { status } = req.body;
    
    console.log('🔄 Попытка смены статуса:', { bookingId, status }); // Для отладки
    
    const validStatuses = ['new', 'contacted', 'confirmed', 'completed', 'cancelled'];
    
    if (!bookingId || !validStatuses.includes(status)) {
      console.error('❌ Ошибка валидации статуса:', { bookingId, status });
      return res.status(400).json({ success: false, message: 'Неверный статус или ID' });
    }

    await db('bookings').where({ id: bookingId }).update({ 
      status: status, 
      updated_at: new Date() 
    });

    console.log('✅ Статус успешно обновлен для заявки:', bookingId);

    // Если это AJAX запрос
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.json({ success: true, message: 'Статус обновлен' });
    }

    // Иначе редирект с сообщением об успехе
    res.redirect('/admin/bookings?success=status_updated');
  } catch (error) {
    console.error('❌ Ошибка при обновлении статуса:', error);
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(500).json({ success: false, message: 'Ошибка сервера' });
    }
    res.redirect('/admin/bookings?error=status_update_failed');
  }
};

// ============================================
// УДАЛЕНИЕ ЗАЯВКИ
// ============================================
exports.deleteBooking = async (req, res) => {
  try {
    const bookingId = req.params.id;
    if (!bookingId) {
      return res.status(400).send('ID заявки не указан');
    }
    
    await db('bookings').where({ id: bookingId }).del();
    res.redirect('/admin/bookings?success=deleted');
  } catch (error) {
    logger.error('Error deleting booking', { error: error.message });
    res.redirect('/admin/bookings?error=deletion_failed');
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
// УПРАВЛЕНИЕ ОТЗЫВАМИ (С УЧЕТОМ РЕАЛЬНОЙ СХЕМЫ БД)
// ============================================

/**
 * Список отзывов с фильтрацией, статистикой и пагинацией
 */
exports.getReviews = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    const filter = req.query.filter || 'all';
    
    let query = db('reviews')
      .select(
        'reviews.*',
        'services.title as service_title'
      )
      .leftJoin('services', 'reviews.service_id', 'services.id');
    
    // Фильтрация по статусу публикации
    if (filter === 'published') {
      query = query.where('reviews.is_published', true);
    } else if (filter === 'pending') {
      query = query.where('reviews.is_published', false);
    }
    
    const reviews = await query.orderBy('reviews.created_at', 'desc').limit(limit).offset(offset);
    const countResult = await query.clone().clearSelect().clearOrder().count('reviews.id as count').first();
    
    const totalPages = Math.ceil(parseInt(countResult.count) / limit);
    
    // Статистика
    const [publishedCount, pendingCount, avgRatingResult] = await Promise.all([
      db('reviews').where({ is_published: true }).count('id as count').first(),
      db('reviews').where({ is_published: false }).count('id as count').first(),
      db('reviews').where({ is_published: true }).avg('rating as avg').first()
    ]);
    
    res.render('admin/reviews/index', {
      title: 'Отзывы клиентов',
      breadcrumb: 'Отзывы',
      currentPath: '/admin/reviews',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      reviews: reviews || [],
      currentFilter: filter,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: parseInt(countResult.count)
      },
      stats: {
        total: parseInt(countResult.count),
        published: parseInt(publishedCount.count),
        pending: parseInt(pendingCount.count),
        avgRating: avgRatingResult.avg ? parseFloat(avgRatingResult.avg).toFixed(1) : '0.0'
      },
      success: req.query.success || null,
      error: req.query.error || null,
      csrfToken: res.locals.csrfToken || ''
    });
    
  } catch (error) {
    console.error('Error loading reviews:', error);
    res.render('admin/reviews/index', {
      title: 'Отзывы клиентов',
      reviews: [],
      currentFilter: 'all',
      pagination: { currentPage: 1, totalPages: 1, totalItems: 0 },
      stats: { total: 0, published: 0, pending: 0, avgRating: '0.0' },
      success: null,
      error: 'server_error',
      csrfToken: res.locals.csrfToken || ''
    });
  }
};

/**
 * AJAX: Переключение публикации отзыва
 */
exports.toggleReviewPublished = async (req, res) => {
  try {
    const reviewId = req.params.id;
    
    if (!reviewId) {
      return res.status(400).json({ success: false, message: 'ID отзыва не указан' });
    }
    
    const review = await db('reviews').where({ id: reviewId }).first();
    
    if (!review) {
      return res.status(404).json({ success: false, message: 'Отзыв не найден' });
    }
    
    const newStatus = !review.is_published;
    
    // Обновляем и is_published, и moderation_status
    await db('reviews').where({ id: reviewId }).update({
      is_published: newStatus,
      moderation_status: newStatus ? 'approved' : 'pending',
      moderated_at: new Date(),
      updated_at: new Date()
    });
    
    // Логируем
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: newStatus ? 'review_published' : 'review_hidden',
      target_type: 'review',
      target_id: parseInt(reviewId),
      ip_address: req.ip
    }).catch(err => console.warn('Failed to log review toggle', err.message));
    
    res.json({
      success: true,
      message: newStatus ? 'Отзыв опубликован' : 'Отзыв скрыт',
      data: { is_published: newStatus }
    });
    
  } catch (error) {
    console.error('Error toggling review:', error);
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
};

/**
 * AJAX: Сохранение ответа от имени мастерской
 */
exports.saveReviewReply = async (req, res) => {
  try {
    const reviewId = req.params.id;
    const { admin_reply } = req.body;
    
    if (!reviewId) {
      return res.status(400).json({ success: false, message: 'ID отзыва не указан' });
    }
    
    if (!admin_reply || admin_reply.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Ответ должен содержать минимум 3 символа'
      });
    }
    
    if (admin_reply.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Ответ слишком длинный (максимум 1000 символов)'
      });
    }
    
    const review = await db('reviews').where({ id: reviewId }).first();
    
    if (!review) {
      return res.status(404).json({ success: false, message: 'Отзыв не найден' });
    }
    
    // ВАЖНО: В БД поле называется admin_response, а не admin_reply!
    await db('reviews').where({ id: reviewId }).update({
      admin_response: admin_reply.trim(), // ← ПРАВИЛЬНОЕ ИМЯ ПОЛЯ
      updated_at: new Date()
    });
    
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'review_replied',
      target_type: 'review',
      target_id: parseInt(reviewId),
      ip_address: req.ip
    }).catch(err => console.warn('Failed to log review reply', err.message));
    
    res.json({
      success: true,
      message: 'Ответ сохранен',
      data: { admin_response: admin_reply.trim() }
    });
    
  } catch (error) {
    console.error('Error saving reply:', error);
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
};

/**
 * AJAX: Отклонение отзыва с обязательной причиной
 */
exports.rejectReview = async (req, res) => {
  try {
    const reviewId = req.params.id;
    const { rejection_reason } = req.body;
    
    if (!reviewId) {
      return res.status(400).json({ success: false, message: 'ID отзыва не указан' });
    }
    
    // Валидация причины отклонения
    if (!rejection_reason || rejection_reason.trim().length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Укажите причину отклонения (минимум 5 символов)'
      });
    }
    
    if (rejection_reason.trim().length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Причина слишком длинная (максимум 500 символов)'
      });
    }
    
    const review = await db('reviews').where({ id: reviewId }).first();
    
    if (!review) {
      return res.status(404).json({ success: false, message: 'Отзыв не найден' });
    }
    
    // Сохраняем причину отклонения и скрываем отзыв
    // Используем admin_response для хранения причины отклонения (чтобы не добавлять новую колонку)
    await db('reviews').where({ id: reviewId }).update({
      is_published: false,
      moderation_status: 'rejected',
      admin_response: `[ОТКЛОНЕНО] ${rejection_reason.trim()}`,
      moderated_at: new Date(),
      updated_at: new Date()
    });
    
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'review_rejected',
      target_type: 'review',
      target_id: parseInt(reviewId),
      ip_address: req.ip
    }).catch(err => console.warn('Failed to log review rejection', err.message));
    
    res.json({
      success: true,
      message: 'Отзыв отклонен'
    });
    
  } catch (error) {
    console.error('Error rejecting review:', error);
    res.status(500).json({ success: false, message: 'Ошибка сервера' });
  }
};

/**
 * Удаление отзыва
 */
exports.deleteReview = async (req, res) => {
  try {
    const reviewId = req.params.id;
    
    if (!reviewId) {
      return res.status(400).send('ID отзыва не указан');
    }
    
    const review = await db('reviews').where({ id: reviewId }).first();
    
    if (!review) {
      return res.redirect('/admin/reviews?error=not_found');
    }
    
    await db('reviews').where({ id: reviewId }).del();
    
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'review_deleted',
      target_type: 'review',
      target_id: parseInt(reviewId),
      ip_address: req.ip
    }).catch(err => console.warn('Failed to log review deletion', err.message));
    
    res.redirect('/admin/reviews?success=deleted');
    
  } catch (error) {
    console.error('Error deleting review:', error);
    res.redirect('/admin/reviews?error=deletion_failed');
  }
};

// ============================================
// УПРАВЛЕНИЕ ГАЛЕРЕЕЙ (ПОЛНАЯ ВЕРСИЯ)
// ============================================

/**
 * Список работ в галерее с пагинацией и фильтрацией
 */
exports.getGallery = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    const serviceFilter = req.query.service || 'all';
    
    // Базовый запрос
    let query = db('gallery')
      .select(
        'gallery.*',
        'services.title as service_title'
      )
      .leftJoin('services', 'gallery.service_id', 'services.id')
      .orderBy('gallery.sort_order', 'asc')
      .orderBy('gallery.created_at', 'desc');
    
    // Применяем фильтр по услуге
    if (serviceFilter !== 'all') {
      query = query.where('gallery.service_id', parseInt(serviceFilter));
    }
    
    // Получаем данные с пагинацией
    const [gallery, countResult] = await Promise.all([
      query.limit(limit).offset(offset),
      query.clone().clearSelect().clearOrder().count('gallery.id as count').first()
    ]);
    
    const totalPages = Math.ceil(parseInt(countResult.count) / limit);
    
    // Для каждой работы получаем изображения
    for (const item of gallery) {
      const images = await db('gallery_images')
        .where({ gallery_id: item.id })
        .orderBy('sort_order', 'asc');
      
      item.images = images;
      item.preview_image = images.find(img => img.image_type === 'after')?.image_url || 
                          images.find(img => img.image_type === 'single')?.image_url ||
                          images[0]?.image_url || null;
    }
    
    // Список активных услуг для фильтра
    const services = await db('services')
      .where({ is_active: true })
      .orderBy('title', 'asc');
    
    res.render('admin/gallery/index', {
      title: 'Галерея работ',
      breadcrumb: 'Галерея',
      currentPath: '/admin/gallery',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      gallery,
      services,
      currentService: serviceFilter,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: parseInt(countResult.count)
      },
      success: req.query.success || null,
      error: req.query.error || null,
      csrfToken: res.locals.csrfToken || ''
    });
    
  } catch (error) {
    logger.error('Error loading gallery', {
      error: error.message,
      stack: error.stack
    });
    
    res.render('admin/gallery/index', {
      title: 'Галерея работ',
      breadcrumb: 'Галерея',
      currentPath: '/admin/gallery',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      gallery: [],
      services: [],
      currentService: 'all',
      pagination: { currentPage: 1, totalPages: 1, totalItems: 0 },
      success: null,
      error: 'server_error',
      csrfToken: res.locals.csrfToken || ''
    });
  }
};

// ============================================
// ФОРМА СОЗДАНИЯ / РЕДАКТИРОВАНИЯ ГАЛЕРЕИ
// ============================================
exports.getGalleryForm = async (req, res) => {
  try {
    const galleryId = req.params.id;
    let gallery = null;
    let images = [];
    
    if (galleryId) {
      gallery = await db('gallery').where({ id: galleryId }).first();
      
      if (!gallery) {
        return res.redirect('/admin/gallery?error=not_found');
      }
      
      images = await db('gallery_images')
        .where({ gallery_id: galleryId })
        .orderBy('sort_order', 'asc');
    }
    
    const services = await db('services')
      .where({ is_active: true })
      .orderBy('title', 'asc');
    
    // Гарантированная передача CSRF токена
    const csrfToken = res.locals.csrfToken || req.session?.csrfToken || '';
    
    res.render('admin/gallery/form', {
      title: galleryId ? 'Редактировать работу' : 'Добавить работу в галерею',
      breadcrumb: galleryId ? `Редактирование: ${gallery.title}` : 'Новая работа',
      currentPath: '/admin/gallery',
      userName: req.session.user?.username || 'Администратор',
      userRole: req.session.user?.role || 'admin',
      gallery: gallery || {},
      images,
      services,
      isEdit: !!galleryId,
      csrfToken: csrfToken,
      errors: req.query.errors ? JSON.parse(req.query.errors) : {},
      oldInput: req.query.old ? JSON.parse(req.query.old) : {}
    });
    
  } catch (error) {
    logger.error('Error loading gallery form', {
      error: error.message,
      stack: error.stack
    });
    
    res.redirect('/admin/gallery?error=server_error');
  }
};

// ============================================
// СОЗДАНИЕ РАБОТЫ В ГАЛЕРЕЕ (С ВАЛИДАЦИЕЙ)
// ============================================
exports.createGalleryItem = async (req, res) => {
  try {
    const { title, description, service_id, duration_days, is_published } = req.body;
    const processedFiles = req.processedFiles || { before: null, after: null };
    
    // ============================================
    // ВАЛИДАЦИЯ
    // ============================================
    const errors = {};
    
    if (!title || !title.trim()) {
      errors.title = 'Название работы обязательно';
    } else if (title.trim().length < 3) {
      errors.title = 'Название должно содержать минимум 3 символа';
    } else if (title.trim().length > 255) {
      errors.title = 'Название слишком длинное (максимум 255 символов)';
    }
    
    if (description && description.trim().length > 2000) {
      errors.description = 'Описание слишком длинное (максимум 2000 символов)';
    }
    
    if (duration_days) {
      const days = parseInt(duration_days);
      if (isNaN(days) || days < 1 || days > 365) {
        errors.duration_days = 'Срок должен быть от 1 до 365 дней';
      }
    }
    
    // Проверяем наличие хотя бы одного фото
    if (!processedFiles.before && !processedFiles.after) {
      errors.images = 'Добавьте хотя бы одно изображение (До или После)';
    }
    
    // Если есть ошибки - возвращаем на форму с сообщениями
    if (Object.keys(errors).length > 0) {
      const queryString = new URLSearchParams({
        errors: JSON.stringify(errors),
        old: JSON.stringify({ title, description, service_id, duration_days, is_published })
      }).toString();
      
      return res.redirect(`/admin/gallery/create?${queryString}`);
    }
    
    // ============================================
    // СОЗДАНИЕ ЗАПИСИ
    // ============================================
    const slug = translit(title.trim()) + '-' + Date.now().toString(36);
    const isActive = is_published === 'on' || is_published === '1' || is_published === true;
    const serviceId = service_id ? parseInt(service_id) : null;
    const durationDays = duration_days ? parseInt(duration_days) : null;
    
    const trx = await db.transaction();
    
    try {
      const [newGallery] = await trx('gallery').insert({
        title: title.trim(),
        slug,
        description: description ? description.trim() : '',
        service_id: serviceId,
        duration_days: durationDays,
        is_published: isActive,
        created_at: new Date(),
        updated_at: new Date()
      }).returning('*');
      
      // Добавляем изображения
      const imageRecords = [];
      
      if (processedFiles.before) {
        imageRecords.push({
          gallery_id: newGallery.id,
          image_url: processedFiles.before.web,
          image_type: 'before',
          alt_text: `${title} - До ремонта`,
          sort_order: 0,
          created_at: new Date()
        });
      }
      
      if (processedFiles.after) {
        imageRecords.push({
          gallery_id: newGallery.id,
          image_url: processedFiles.after.web,
          image_type: 'after',
          alt_text: `${title} - После ремонта`,
          sort_order: 1,
          created_at: new Date()
        });
      }
      
      if (imageRecords.length > 0) {
        await trx('gallery_images').insert(imageRecords);
      }
      
      await trx.commit();
      
      // Логируем
      await db('admin_logs').insert({
        user_id: req.session.userId,
        action: 'gallery_created',
        target_type: 'gallery',
        target_id: newGallery.id,
        ip_address: req.ip,
        user_agent: req.get('User-Agent')
      }).catch(err => logger.warn('Failed to log gallery creation', { error: err.message }));
      
      logger.info('Gallery item created', {
        userId: req.session.userId,
        galleryId: newGallery.id,
        title,
        hasBefore: !!processedFiles.before,
        hasAfter: !!processedFiles.after
      });
      
      res.redirect('/admin/gallery?success=created');
      
    } catch (error) {
      await trx.rollback();
      throw error;
    }
    
  } catch (error) {
    logger.error('Error creating gallery item', {
      error: error.message,
      stack: error.stack
    });
    
    res.redirect('/admin/gallery?error=creation_failed');
  }
};

// ============================================
// ОБНОВЛЕНИЕ РАБОТЫ В ГАЛЕРЕЕ (С ВАЛИДАЦИЕЙ)
// ============================================
exports.updateGalleryItem = async (req, res) => {
  try {
    const galleryId = req.params.id;
    const { title, description, service_id, duration_days, is_published } = req.body;
    const processedFiles = req.processedFiles || { before: null, after: null };
    
    if (!galleryId) {
      return res.status(400).send('ID работы не указан');
    }
    
    // ============================================
    // ВАЛИДАЦИЯ
    // ============================================
    const errors = {};
    
    if (!title || !title.trim()) {
      errors.title = 'Название работы обязательно';
    } else if (title.trim().length < 3) {
      errors.title = 'Название должно содержать минимум 3 символа';
    } else if (title.trim().length > 255) {
      errors.title = 'Название слишком длинное (максимум 255 символов)';
    }
    
    if (description && description.trim().length > 2000) {
      errors.description = 'Описание слишком длинное (максимум 2000 символов)';
    }
    
    if (duration_days) {
      const days = parseInt(duration_days);
      if (isNaN(days) || days < 1 || days > 365) {
        errors.duration_days = 'Срок должен быть от 1 до 365 дней';
      }
    }
    
    // Если есть ошибки - возвращаем на форму
    if (Object.keys(errors).length > 0) {
      const queryString = new URLSearchParams({
        errors: JSON.stringify(errors),
        old: JSON.stringify({ title, description, service_id, duration_days, is_published })
      }).toString();
      
      return res.redirect(`/admin/gallery/${galleryId}/edit?${queryString}`);
    }
    
    // Проверяем существование
    const existing = await db('gallery').where({ id: galleryId }).first();
    if (!existing) {
      return res.redirect('/admin/gallery?error=not_found');
    }
    
    const isActive = is_published === 'on' || is_published === '1' || is_published === true;
    const serviceId = service_id ? parseInt(service_id) : null;
    const durationDays = duration_days ? parseInt(duration_days) : null;
    
    // Обновляем основную запись
    await db('gallery').where({ id: galleryId }).update({
      title: title.trim(),
      description: description ? description.trim() : '',
      service_id: serviceId,
      duration_days: durationDays,
      is_published: isActive,
      updated_at: new Date()
    });
    
    // Если загружены новые фото - добавляем их
    if (processedFiles.before || processedFiles.after) {
      const imageRecords = [];
      
      if (processedFiles.before) {
        imageRecords.push({
          gallery_id: galleryId,
          image_url: processedFiles.before.web,
          image_type: 'before',
          alt_text: `${title} - До ремонта`,
          sort_order: 0,
          created_at: new Date()
        });
      }
      
      if (processedFiles.after) {
        imageRecords.push({
          gallery_id: galleryId,
          image_url: processedFiles.after.web,
          image_type: 'after',
          alt_text: `${title} - После ремонта`,
          sort_order: 1,
          created_at: new Date()
        });
      }
      
      if (imageRecords.length > 0) {
        await db('gallery_images').insert(imageRecords);
      }
    }
    
    // Логируем
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'gallery_updated',
      target_type: 'gallery',
      target_id: parseInt(galleryId),
      ip_address: req.ip
    }).catch(err => logger.warn('Failed to log gallery update', { error: err.message }));
    
    logger.info('Gallery item updated', {
      userId: req.session.userId,
      galleryId
    });
    
    res.redirect('/admin/gallery?success=updated');
    
  } catch (error) {
    logger.error('Error updating gallery item', {
      error: error.message,
      stack: error.stack
    });
    
    res.redirect(`/admin/gallery/${req.params.id}/edit?error=update_failed`);
  }
};

/**
 * Удаление работы из галереи
 */
exports.deleteGalleryItem = async (req, res) => {
  try {
    const galleryId = req.params.id;
    
    if (!galleryId) {
      return res.status(400).send('ID работы не указан');
    }
    
    // Получаем работу и её изображения
    const gallery = await db('gallery').where({ id: galleryId }).first();
    
    if (!gallery) {
      return res.redirect('/admin/gallery?error=not_found');
    }
    
    const images = await db('gallery_images').where({ gallery_id: galleryId });
    
    // Удаляем из БД (каскадно удалятся gallery_images)
    await db('gallery').where({ id: galleryId }).del();
    
    // Удаляем файлы изображений
    for (const img of images) {
      try {
        const baseName = path.basename(img.image_url, '_web.webp');
        const dir = path.join(__dirname, '../../public/uploads/gallery');
        
        // Удаляем все версии
        for (const suffix of ['_thumbnail.webp', '_web.webp', '_full.webp']) {
          const filePath = path.join(dir, baseName + suffix);
          try {
            await fs.unlink(filePath);
          } catch (e) {
            // Файл может не существовать
          }
        }
      } catch (e) {
        logger.warn('Failed to delete image file', {
          file: img.image_url,
          error: e.message
        });
      }
    }
    
    // Логируем
    await db('admin_logs').insert({
      user_id: req.session.userId,
      action: 'gallery_deleted',
      target_type: 'gallery',
      target_id: parseInt(galleryId),
      ip_address: req.ip
    });
    
    logger.info('Gallery item deleted', {
      userId: req.session.userId,
      galleryId,
      title: gallery.title
    });
    
    res.redirect('/admin/gallery?success=deleted');
    
  } catch (error) {
    logger.error('Error deleting gallery item', {
      error: error.message,
      stack: error.stack
    });
    
    res.redirect('/admin/gallery?error=deletion_failed');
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