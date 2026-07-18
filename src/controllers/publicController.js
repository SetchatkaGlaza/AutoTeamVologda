// src/controllers/publicController.js
const { logger } = require('../utils/logger');
const serviceService = require('../services/serviceService');
const db = require('../db/knex');

// ============================================
// ГЛАВНАЯ СТРАНИЦА
// ============================================
exports.home = async (req, res) => {
  try {
    const serviceService = require('../services/serviceService');
    const reviewService = require('../services/reviewService');
    const galleryService = require('../services/galleryService');
    
    // Получаем активные услуги
    let services = [];
    try {
      const allServices = await serviceService.getAllActive();
      services = allServices.slice(0, 4);
    } catch (err) {
      logger.warn('Could not load services for home page', { error: err.message });
    }
    
    // Получаем опубликованные отзывы (для бесконечной ленты нужно минимум 6-8)
    let reviews = [];
    let reviewStats = null;
    try {
      const reviewsData = await reviewService.getPublished({
        page: 1,
        limit: 10,
      });
      reviews = reviewsData.reviews;
      reviewStats = await reviewService.getStats();
    } catch (err) {
      logger.warn('Could not load reviews for home page', { error: err.message });
    }
    
    // Получаем галерею
    let gallery = [];
    try {
      const galleryData = await galleryService.getPublished({
        page: 1,
        limit: 9,
      });
      gallery = galleryData.works;
    } catch (err) {
      logger.warn('Could not load gallery for home page', { error: err.message });
    }
    
    // Получаем настройки контактов из БД (для мини-контактов)
    let contacts = {
      phone: res.locals.sitePhone || '+7 (999) 790-90-91',
      phoneRaw: res.locals.sitePhoneRaw || '+79997909091',
      email: res.locals.siteEmail || 'info@autoteamvologda.ru',
      address: res.locals.siteAddress || 'г. Вологда, ул. Саммера, д. 70',
      workHours: res.locals.workHours || 'Пн-Вс: 09:00 - 21:00',
      mapLat: res.locals.settings?.map_latitude || 59.2239,
      mapLng: res.locals.settings?.map_longitude || 39.8847,
      vkUrl: res.locals.vkUrl || 'https://vk.com/autoteamvologda',
    };
    
    res.render('pages/home/index', {
      title: 'AutoTeamVologda — Профессиональный ремонт автомобилей в Вологде',
      metaDescription: 'Автосервис AutoTeamVologda в Вологде. Качественный ремонт автомобилей любых марок. Кузовной ремонт, покраска, полировка, ремонт бамперов.',
      metaKeywords: 'автосервис вологда, кузовной ремонт, покраска авто, полировка, ремонт бамперов',
      ogImage: '/images/og-home.jpg',
      services,
      gallery,
      reviews,
      reviewStats,
      contacts,
      csrfToken: res.locals.csrfToken,
    });
  } catch (error) {
    logger.error('Error loading home page', {
      error: error.message,
      stack: error.stack,
    });
    
    res.render('pages/home/index', {
      title: 'AutoTeamVologda — Профессиональный ремонт автомобилей в Вологде',
      metaDescription: 'Автосервис AutoTeamVologda в Вологде.',
      services: [],
      gallery: [],
      reviews: [],
      reviewStats: null,
      contacts: {},
      csrfToken: res.locals.csrfToken,
    });
  }
};

// ============================================
// СТРАНИЦА УСЛУГ (СПИСОК)
// ============================================
exports.services = async (req, res) => {
  try {
    const serviceService = require('../services/serviceService');
    const servicePriceService = require('../services/servicePriceService');
    
    // Получаем все активные услуги
    const services = await serviceService.getAllActive();
    
    // Для каждой услуги получаем минимальную цену из прайса
    const servicesWithPrices = await Promise.all(
      services.map(async (service) => {
        const priceRange = await servicePriceService.getPriceRange(service.id);
        return {
          ...service,
          priceFrom: priceRange.min,
          priceTo: priceRange.max,
        };
      })
    );
    
    res.render('pages/services/index', {
      title: 'Услуги автосервиса в Вологде — Покраска, Сварка, Полировка | AutoTeamVologda',
      metaDescription: 'Полный спектр услуг автосервиса в Вологде: кузовной ремонт, покраска, сварка, полировка, ремонт бамперов. Честные цены, гарантия качества. Запишитесь онлайн!',
      metaKeywords: 'услуги автосервиса вологда, покраска авто, кузовной ремонт, сварка, полировка, ремонт бамперов',
      services: servicesWithPrices,
    });
  } catch (error) {
    logger.error('Error loading services page', {
      error: error.message,
      stack: error.stack,
    });
    
    res.render('pages/services/index', {
      title: 'Услуги автосервиса | AutoTeamVologda',
      metaDescription: 'Услуги автосервиса в Вологде.',
      services: [],
    });
  }
};
// ============================================
// ДЕТАЛЬНАЯ СТРАНИЦА УСЛУГИ
// ============================================
exports.serviceDetail = async (req, res) => {
  try {
    const { slug } = req.params;
    const serviceService = require('../services/serviceService');
    const servicePriceService = require('../services/servicePriceService');
    const galleryService = require('../services/galleryService');

    // Получаем услугу по slug
    const service = await serviceService.findBySlug(slug);

    if (!service) {
      return res.status(404).render('pages/errors/404', {
        title: 'Услуга не найдена | AutoTeamVologda',
        url: req.originalUrl,
      });
    }

    // Получаем прайс-лист для этой услуги
    const prices = await servicePriceService.getByServiceId(service.id);
    
    // Получаем до 3-х последних работ из галереи, привязанных к этой услуге
    const galleryData = await galleryService.getPublished({
      page: 1,
      limit: 3,
      serviceId: service.id
    });
    const relatedGallery = galleryData.works;

    // Определяем табы "Виды работ" на основе slug (согласно спецификации ТЗ)
    const tabsData = {
      'pokraska': [
        { id: 'local', title: 'Локальная покраска', desc: 'Устранение царапин, сколов и потертостей без полной перекраски элемента.' },
        { id: 'element', title: 'Покраска элемента', desc: 'Полная окраска отдельной детали (дверь, крыло, бампер) с разбором и сборкой.' },
        { id: 'full', title: 'Полная покраска', desc: 'Комплексное восстановление лакокрасочного покрытия всего кузова.' }
      ],
      'svarka': [
        { id: 'sill', title: 'Переварка порогов', desc: 'Полная замена гнилых порогов с усилением и антикоррозийной обработкой.' },
        { id: 'bottom', title: 'Ремонт днища и арок', desc: 'Устранение сквозной коррозии, замена латками или целыми элементами.' },
        { id: 'frame', title: 'Стапельные работы', desc: 'Вытяжка кузова после ДТП на электронном стапеле для восстановления геометрии.' }
      ],
      'polirovka': [
        { id: 'restore', title: 'Восстановительная полировка', desc: 'Глубокая обработка кузова для удаления царапин, потертостей и помутнений.' },
        { id: 'protect', title: 'Защитная полировка', desc: 'Нанесение защитного воска, силана или керамики после восстановительной полировки.' },
        { id: 'headlights', title: 'Полировка фар', desc: 'Устранение желтизны и помутнения оптики с последующим бронированием.' }
      ],
      'remont-bamperov': [
        { id: 'plastic', title: 'Пайка пластика', desc: 'Термическое восстановление трещин и разрывов на пластиковых бамперах.' },
        { id: 'geometry', title: 'Восстановление геометрии', desc: 'Вытягивание вмятин с использованием строительного фена и аккуратной правки.' },
        { id: 'buildup', title: 'Наращивание фрагментов', desc: 'Создание утерянных кусков пластика с помощью армирующей сетки и эпоксидной смолы.' }
      ]
    };

    const tabs = tabsData[service.slug] || [];

    res.render('pages/services/detail', {
      title: `${service.seo_title || service.title} в Вологде | AutoTeamVologda`,
      metaDescription: service.seo_description || service.short_description,
      metaKeywords: `${service.title.toLowerCase()}, ${service.title.toLowerCase()} вологда`,
      service,
      prices,
      tabs,
      relatedGallery,
      breadcrumbs: [
        { title: 'Главная', url: '/' },
        { title: 'Услуги', url: '/services' },
        { title: service.title, url: `/services/${service.slug}` }
      ]
    });
  } catch (error) {
    logger.error('Error loading service detail', { 
      error: error.message, 
      stack: error.stack, 
      slug: req.params.slug 
    });
    res.status(500).render('pages/errors/500', { 
      title: 'Ошибка сервера | AutoTeamVologda', 
      error: error.message 
    });
  }
};

// ============================================
// СТРАНИЦА ГАЛЕРЕИ
// ============================================
exports.gallery = async (req, res) => {
  try {
    const galleryService = require('../services/galleryService');
    
    // Получаем параметры из запроса
    const page = parseInt(req.query.page) || 1;
    const limit = 12; // Количество элементов на страницу
    const categorySlug = req.query.category || null;
    
    // Получаем все активные категории для фильтров
    const categories = await galleryService.getCategories(true);
    
    // Определяем ID категории, если передан slug
    let categoryId = null;
    if (categorySlug) {
      const category = await galleryService.getCategoryBySlug(categorySlug);
      if (category) {
        categoryId = category.id;
      }
    }
    
    // Получаем работы с пагинацией и фильтрацией
    const galleryData = await galleryService.getPublished({
      page,
      limit,
      categoryId,
    });
    
    // Для AJAX-запросов возвращаем только JSON
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.json({
        success: true,
        works: galleryData.works,
        pagination: galleryData.pagination,
      });
    }
    
    // Для обычных запросов рендерим страницу
    res.render('pages/gallery/index', {
      title: 'Галерея работ автосервиса AutoTeamVologda — До и После',
      metaDescription: 'Реальные примеры работ автосервиса AutoTeamVologda в Вологде. Покраска, сварка, полировка, ремонт бамперов. Фото до и после ремонта.',
      metaKeywords: 'галерея автосервис вологда, фото до и после, покраска авто примеры, ремонт бамперов фото',
      categories,
      works: galleryData.works,
      pagination: galleryData.pagination,
      currentCategory: categorySlug,
    });
  } catch (error) {
    logger.error('Error loading gallery page', {
      error: error.message,
      stack: error.stack,
    });
    
    res.render('pages/gallery/index', {
      title: 'Галерея работ | AutoTeamVologda',
      metaDescription: 'Галерея работ автосервиса.',
      categories: [],
      works: [],
      pagination: { current: 1, totalPages: 0, hasNext: false, hasPrev: false },
      currentCategory: null,
    });
  }
};

// ============================================
// ДЕТАЛЬНАЯ СТРАНИЦА ГАЛЕРЕИ
// ============================================
exports.galleryDetail = async (req, res) => {
  try {
    const { id } = req.params;
    
    let galleryItem = null;
    let relatedItems = [];
    
    try {
      // Получаем работу по ID
      galleryItem = await db('gallery')
        .where({ id, is_published: true })
        .first();
      
      if (!galleryItem) {
        return res.status(404).render('pages/errors/404', {
          title: 'Работа не найдена | AutoTeamVologda',
          url: req.originalUrl,
        });
      }
      
      // Получаем связанные работы (из той же категории)
      relatedItems = await db('gallery')
        .where({ 
          is_published: true, 
          category_slug: galleryItem.category_slug 
        })
        .whereNot({ id: galleryItem.id })
        .orderBy('created_at', 'desc')
        .limit(4);
    } catch (err) {
      // Таблица gallery ещё не создана
      return res.status(404).render('pages/errors/404', {
        title: 'Работа не найдена | AutoTeamVologda',
        url: req.originalUrl,
      });
    }
    
    const breadcrumbs = [
      { title: 'Главная', url: '/' },
      { title: 'Галерея', url: '/gallery' },
      { title: galleryItem.title, url: `/gallery/${galleryItem.id}` },
    ];
    
    res.render('pages/gallery/detail', {
      title: `${galleryItem.title} | Галерея работ | AutoTeamVologda`,
      metaDescription: galleryItem.description || galleryItem.title,
      galleryItem,
      relatedItems,
      breadcrumbs,
    });
  } catch (error) {
    logger.error('Error loading gallery detail', {
      error: error.message,
      stack: error.stack,
      id: req.params.id,
    });
    
    res.status(500).render('pages/errors/500', {
      title: 'Ошибка сервера | AutoTeamVologda',
      error: error.message,
    });
  }
};

// ============================================
// СТРАНИЦА ОТЗЫВОВ
// ============================================
exports.reviews = async (req, res) => {
  try {
    const reviewService = require('../services/reviewService');
    const serviceService = require('../services/serviceService');
    
    const page = parseInt(req.query.page) || 1;
    const limit = 9;
    
    // Получаем опубликованные отзывы с пагинацией
    const { reviews, pagination } = await reviewService.getPublished({
      page,
      limit,
    });
    
    // Получаем статистику отзывов
    const stats = await reviewService.getStats();
    
    // Получаем список активных услуг для select в форме
    const services = await serviceService.getAllActive();
    
    // Для AJAX-запросов возвращаем JSON
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.json({
        success: true,
        reviews,
        pagination,
      });
    }
    
    // Для обычных запросов рендерим страницу
    res.render('pages/reviews/index', {
      title: 'Отзывы клиентов о кузовном ремонте в Вологде | AutoTeamVologda',
      metaDescription: `Отзывы клиентов AutoTeamVologda. Средняя оценка ${stats.averageRating.toFixed(1)} из 5 на основе ${stats.published} отзывов. Реальные истории преображения автомобилей в Вологде.`,
      metaKeywords: 'отзывы автосервис вологда, отзывы клиентов, рейтинг, покраска авто отзывы',
      reviews,
      pagination,
      stats,
      services,
      csrfToken: res.locals.csrfToken,
    });
  } catch (error) {
    logger.error('Error loading reviews page', {
      error: error.message,
      stack: error.stack,
    });
    
    res.render('pages/reviews/index', {
      title: 'Отзывы клиентов | AutoTeamVologda',
      metaDescription: 'Отзывы наших клиентов.',
      reviews: [],
      pagination: { current: 1, totalPages: 0, hasNext: false, hasPrev: false },
      stats: { total: 0, published: 0, pending: 0, averageRating: 0, ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } },
      services: [],
      csrfToken: res.locals.csrfToken,
    });
  }
};

// ============================================
// ОБРАБОТКА ФОРМЫ ОТЗЫВА (AJAX)
// ============================================
exports.submitReview = async (req, res) => {
  try {
    const reviewService = require('../services/reviewService');
    const { customer_name, phone, rating, comment, service_id } = req.body;
    
    // Валидация
    const errors = {};
    
    if (!customer_name || customer_name.trim().length < 2) {
      errors.customer_name = 'Имя должно содержать минимум 2 символа';
    }
    
    if (!phone || !/^\+?[0-9\s\-\(\)]{10,20}$/.test(phone)) {
      errors.phone = 'Введите корректный номер телефона';
    }
    
    if (!rating || rating < 1 || rating > 5) {
      errors.rating = 'Выберите оценку от 1 до 5';
    }
    
    if (!comment || comment.trim().length < 20) {
      errors.comment = 'Текст отзыва должен содержать минимум 20 символов';
    }
    
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Ошибка валидации',
        errors,
      });
    }
    
    // Создаем отзыв (со статусом pending — на модерации)
    const review = await reviewService.create({
      customer_name: customer_name.trim(),
      phone, // Хэш телефона будет создан в сервисе
      rating: parseInt(rating),
      comment: comment.trim(),
      service_id: service_id ? parseInt(service_id) : null,
    });
    
    logger.info('New review submitted (pending moderation)', {
      reviewId: review.id,
      customerName: customer_name,
      rating,
    });
    
    res.status(201).json({
      success: true,
      message: 'Спасибо! Ваш отзыв будет опубликован после проверки модератором.',
      reviewId: review.id,
    });
    
  } catch (error) {
    logger.error('Error submitting review', {
      error: error.message,
      stack: error.stack,
    });
    
    res.status(500).json({
      success: false,
      message: 'Произошла ошибка при отправке отзыва. Попробуйте позже.',
    });
  }
};

// ============================================
// СТРАНИЦА ЗАПИСИ (BOOKING)
// ============================================
exports.booking = async (req, res) => {
  try {
    const serviceService = require('../services/serviceService');
    
    // Получаем все активные услуги для select
    const services = await serviceService.getAllActive();
    
    // Получаем предзаполненные данные из URL-параметров
    const prefillServiceId = req.query.service ? parseInt(req.query.service) : null;
    const prefillCarModel = req.query.car || '';
    
    // Проверяем, существует ли услуга с таким ID
    let selectedService = null;
    if (prefillServiceId) {
      selectedService = services.find(s => s.id === prefillServiceId);
    }
    
    res.render('pages/booking/index', {
      title: 'Записаться на ремонт автомобиля в Вологде | AutoTeamVologda',
      metaDescription: 'Онлайн-запись на кузовной ремонт, покраску, полировку в автосервисе AutoTeamVologda. Бесплатная диагностика, гарантия качества. Заполните форму — мы свяжемся в течение 15 минут.',
      metaKeywords: 'записаться автосервис вологда, онлайн запись, ремонт авто запись, покраска запись',
      services,
      prefillServiceId,
      prefillCarModel,
      selectedService,
      csrfToken: res.locals.csrfToken,
    });
  } catch (error) {
    logger.error('Error loading booking page', {
      error: error.message,
      stack: error.stack,
    });
    
    res.render('pages/booking/index', {
      title: 'Записаться | AutoTeamVologda',
      metaDescription: 'Онлайн-запись на ремонт автомобиля.',
      services: [],
      prefillServiceId: null,
      prefillCarModel: '',
      selectedService: null,
      csrfToken: res.locals.csrfToken,
    });
  }
};

// ============================================
// ОБРАБОТКА ФОРМЫ ЗАПИСИ (AJAX)
// ============================================
exports.bookingSubmit = async (req, res) => {
  try {
    const bookingService = require('../services/bookingService');
    const { name, phone, email, service_id, car_model, desired_date, desired_time_slot, comment } = req.body;
    
    // Валидация
    const errors = {};
    
    if (!name || name.trim().length < 2) {
      errors.name = 'Имя должно содержать минимум 2 символа';
    }
    
    if (!phone || !/^\+?[0-9\s\-\(\)]{10,20}$/.test(phone)) {
      errors.phone = 'Введите корректный номер телефона';
    }
    
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Введите корректный email';
    }
    
    if (!service_id) {
      errors.service_id = 'Выберите услугу';
    }
    
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Ошибка валидации',
        errors,
      });
    }
    
    // Защита от спама: не более 3 заявок с одного IP за 10 минут
    const hasRecent = await bookingService.hasRecentBookingFromIP(req.ip, 10);
    if (hasRecent) {
      return res.status(429).json({
        success: false,
        message: 'Слишком много заявок. Пожалуйста, попробуйте позже.',
      });
    }
    
    // Создаем заявку
    const booking = await bookingService.create({
      customer_name: name.trim(),
      phone: phone.trim(),
      email: email ? email.trim() : null,
      service_id: parseInt(service_id),
      car_model: car_model ? car_model.trim() : null,
      desired_date: desired_date || null,
      desired_time_slot: desired_time_slot || null,
      comment: comment ? comment.trim() : null,
      status: 'new',
      source: 'website',
      ip_address: req.ip,
      user_agent: req.get('User-Agent'),
    });
    
    logger.info('New booking created via website', {
      bookingId: booking.id,
      name,
      phone,
      service_id,
      ip: req.ip,
    });
    
    // TODO: Отправка email-уведомления (этап 7.4)
    // TODO: Отправка Telegram-уведомления (этап 7.5)
    
    res.status(201).json({
      success: true,
      message: 'Заявка успешно отправлена! Мы свяжемся с вами в течение 15 минут.',
      bookingId: booking.id,
    });
    
  } catch (error) {
    logger.error('Error submitting booking', {
      error: error.message,
      stack: error.stack,
    });
    
    res.status(500).json({
      success: false,
      message: 'Произошла ошибка при отправке заявки. Попробуйте позже.',
    });
  }
};

// ============================================
// СТРАНИЦА УСПЕШНОЙ ЗАПИСИ
// ============================================
exports.bookingSuccess = (req, res) => {
  res.render('pages/booking/success', {
    title: 'Заявка отправлена | AutoTeamVologda',
    metaDescription: 'Ваша заявка успешно отправлена. Мы свяжемся с вами в ближайшее время.',
  });
};

// ============================================
// СТРАНИЦА КОНТАКТОВ
// ============================================
exports.contacts = async (req, res) => {
  try {
    const settings = res.locals.settings || {};
    
    // Формируем объект контактов из настроек
    const contacts = {
      phone: settings.site_phone || '+7 (999) 790-90-91',
      phoneRaw: settings.site_phone_raw || '+79997909091',
      email: settings.site_email || 'info@autoteamvologda.ru',
      address: settings.site_address || 'г. Вологда, ул. Саммера, д. 70',
      workHours: settings.work_hours || 'Пн-Вс: 09:00 - 21:00',
      workHoursStart: settings.work_hours_start || '09:00',
      workHoursEnd: settings.work_hours_end || '21:00',
      mapLat: settings.map_latitude || 59.2239,
      mapLng: settings.map_longitude || 39.8847,
      mapZoom: settings.map_zoom || 16,
      vkUrl: settings.vk_url || 'https://vk.com/autoteamvologda',
      telegramUrl: settings.telegram_url || '',
      whatsappNumber: settings.whatsapp_number || '+79997909091',
    };
    
    // Динамический статус "Открыто/Закрыто" (вычисляется на сервере для SSR)
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const [startH, startM] = contacts.workHoursStart.split(':').map(Number);
    const [endH, endM] = contacts.workHoursEnd.split(':').map(Number);
    const startMinutes = startH * 60 + startM;
    const endMinutes = endH * 60 + endM;
    
    const isOpen = currentTime >= startMinutes && currentTime < endMinutes;
    
    res.render('pages/contacts/index', {
      title: 'Контакты AutoTeamVologda — Адрес, телефон, карта проезда в Вологде',
      metaDescription: 'Как добраться до мастерской AutoTeamVologda в Вологде. Адрес: ' + contacts.address + ', телефон ' + contacts.phone + ', режим работы: ' + contacts.workHours + '. Построить маршрут на карте.',
      metaKeywords: 'контакты автосервис вологда, адрес, телефон, режим работы, как добраться, карта',
      contacts,
      isOpen,
      csrfToken: res.locals.csrfToken,
    });
  } catch (error) {
    logger.error('Error loading contacts page', {
      error: error.message,
      stack: error.stack,
    });
    
    res.render('pages/contacts/index', {
      title: 'Контакты | AutoTeamVologda',
      metaDescription: 'Контактная информация.',
      contacts: {
        phone: '+7 (999) 790-90-91',
        phoneRaw: '+79997909091',
        email: 'info@autoteamvologda.ru',
        address: 'г. Вологда, ул. Саммера, д. 70',
        workHours: 'Пн-Вс: 09:00 - 21:00',
        mapLat: 59.2239,
        mapLng: 39.8847,
        mapZoom: 16,
        vkUrl: 'https://vk.com/autoteamvologda',
      },
      isOpen: true,
      csrfToken: res.locals.csrfToken,
    });
  }
};

// ============================================
// ОБРАБОТКА ФОРМЫ ОБРАТНОЙ СВЯЗИ (AJAX)
// ============================================
exports.contactSubmit = async (req, res) => {
  try {
    const { name, contact, subject, message } = req.body;
    
    // Валидация
    const errors = {};
    
    if (!name || name.trim().length < 2) {
      errors.name = 'Имя должно содержать минимум 2 символа';
    }
    
    if (!contact || (!/^\+?[0-9\s\-\(\)]{10,20}$/.test(contact) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact))) {
      errors.contact = 'Введите корректный телефон или email';
    }
    
    if (!subject) {
      errors.subject = 'Выберите тему обращения';
    }
    
    if (!message || message.trim().length < 10) {
      errors.message = 'Сообщение должно содержать минимум 10 символов';
    }
    
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Ошибка валидации',
        errors,
      });
    }
    
    // Защита от спама
    const db = require('../db/knex');
    const recentCount = await db('bookings')
      .where('ip_address', req.ip)
      .whereRaw(`created_at > NOW() - INTERVAL '10 minutes'`)
      .count('id as count')
      .first();
    
    if (parseInt(recentCount.count) >= 3) {
      return res.status(429).json({
        success: false,
        message: 'Слишком много сообщений. Пожалуйста, попробуйте позже.',
      });
    }
    
    // Сохраняем сообщение в БД (используем таблицу bookings с типом message)
    await db('bookings').insert({
      customer_name: name.trim(),
      phone: contact.trim(),
      comment: `[Тема: ${subject}] ${message.trim()}`,
      status: 'new',
      source: 'contact_form',
      ip_address: req.ip,
      user_agent: req.get('User-Agent'),
      created_at: new Date(),
      updated_at: new Date(),
    });
    
    logger.info('New contact message submitted', {
      name,
      subject,
      ip: req.ip,
    });
    
    res.status(201).json({
      success: true,
      message: 'Сообщение отправлено! Мы ответим вам в течение часа.',
    });
    
  } catch (error) {
    logger.error('Error submitting contact form', {
      error: error.message,
      stack: error.stack,
    });
    
    res.status(500).json({
      success: false,
      message: 'Произошла ошибка при отправке сообщения. Попробуйте позже.',
    });
  }
};

// ============================================
// СТРАНИЦА "ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ"
// ============================================
exports.privacyPolicy = (req, res) => {
  res.render('pages/privacy/index', {
    title: 'Политика конфиденциальности | AutoTeamVologda',
    metaDescription: 'Политика обработки персональных данных на сайте AutoTeamVologda. Узнайте, как мы защищаем вашу информацию, какие данные собираем и как их используем.',
    metaKeywords: 'политика конфиденциальности, обработка персональных данных, защита информации, автовологдата',
    metaRobots: 'noindex, follow',
    canonicalUrl: (res.locals.appUrl || 'http://localhost:3000') + '/privacy-policy',
  });
};

// ============================================
// ДИНАМИЧЕСКИЕ СТРАНИЦЫ (О компании, FAQ, Условия)
// ============================================

// Универсальный метод для загрузки динамических страниц
const loadDynamicPage = async (req, res, slug) => {
  try {
    const pageService = require('../services/pageService');
    const page = await pageService.findBySlug(slug);
    
    if (!page) {
      return res.status(404).render('pages/errors/404', {
        title: 'Страница не найдена | AutoTeamVologda',
        url: req.originalUrl,
      });
    }
    
    res.render('pages/dynamic/index', {
      title: page.seo_title || page.title,
      metaDescription: page.seo_description || '',
      page,
    });
  } catch (error) {
    logger.error('Error loading dynamic page', {
      error: error.message,
      slug,
    });
    
    res.status(500).render('pages/errors/500', {
      title: 'Ошибка сервера | AutoTeamVologda',
      error: error.message,
    });
  }
};

exports.about = (req, res) => loadDynamicPage(req, res, 'about');
exports.faq = (req, res) => loadDynamicPage(req, res, 'faq');
exports.terms = (req, res) => loadDynamicPage(req, res, 'terms');
exports.privacyPolicy = (req, res) => loadDynamicPage(req, res, 'privacy-policy');

// ============================================
// ОБРАБОТКА ФОРМЫ КОНТАКТОВ
// ============================================
exports.contactsSubmit = async (req, res) => {
  try {
    const { name, email, phone, message } = req.body;
    
    // Валидация
    const errors = {};
    
    if (!name || name.trim().length < 2) {
      errors.name = 'Имя должно содержать минимум 2 символа';
    }
    
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Введите корректный email';
    }
    
    if (!message || message.trim().length < 10) {
      errors.message = 'Сообщение должно содержать минимум 10 символов';
    }
    
    if (Object.keys(errors).length > 0) {
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.status(400).json({
          success: false,
          errors,
        });
      }
      
      return res.status(400).render('pages/contacts/index', {
        title: 'Контакты | AutoTeamVologda',
        metaDescription: 'Контактная информация.',
        contacts: {},
        csrfToken: res.locals.csrfToken,
        formData: { name, email, phone, message },
        errors,
      });
    }
    
    // Сохраняем сообщение в БД (если таблица существует)
    try {
      await db('contact_messages').insert({
        name: name.trim(),
        email: email.trim(),
        phone: phone ? phone.trim() : null,
        message: message.trim(),
        ip_address: req.ip,
        user_agent: req.get('User-Agent'),
        is_read: false,
        created_at: new Date(),
      });
      
      logger.info('New contact message received', {
        name,
        email,
        ip: req.ip,
      });
      
      // TODO: Отправка email-уведомления (этап 7.4)
      
    } catch (err) {
      logger.error('Error saving contact message', {
        error: err.message,
        stack: err.stack,
      });
    }
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.json({
        success: true,
        message: 'Сообщение успешно отправлено! Мы ответим вам в ближайшее время.',
      });
    }
    
    res.redirect('/contacts?success=1');
    
  } catch (error) {
    logger.error('Error processing contact form', {
      error: error.message,
      stack: error.stack,
    });
    
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(500).json({
        success: false,
        message: 'Произошла ошибка при отправке сообщения.',
      });
    }
    
    res.status(500).render('pages/errors/500', {
      title: 'Ошибка сервера | AutoTeamVologda',
      error: error.message,
    });
  }
};

// ============================================
// ПОЛИТИКА КОНФИДЕНЦИАЛЬНОСТИ
// ============================================
exports.privacy = (req, res) => {
  res.render('pages/privacy/index', {
    title: 'Политика конфиденциальности | AutoTeamVologda',
    metaDescription: 'Политика конфиденциальности автосервиса AutoTeamVologda. Как мы обрабатываем ваши персональные данные.',
    metaRobots: 'noindex, follow',
  });
};

// ============================================
// СТРАНИЦА "О НАС" (если нужна)
// ============================================
exports.about = (req, res) => loadDynamicPage(req, res, 'about');

// ============================================
// ПОИСК (AJAX)
// ============================================
exports.search = async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.json({
        success: true,
        results: [],
        query: q || '',
      });
    }
    
    const query = q.trim().toLowerCase();
    const results = [];
    
    // Поиск по услугам
    try {
      const services = await db('services')
        .where({ is_active: true })
        .where(function() {
          this.where('title', 'ilike', `%${query}%`)
              .orWhere('short_description', 'ilike', `%${query}%`);
        })
        .limit(5);
      
      services.forEach(s => {
        results.push({
          type: 'service',
          title: s.title,
          description: s.short_description,
          url: `/services/${s.slug}`,
          icon: '🔧',
        });
      });
    } catch (err) {}
    
    // Поиск по галерее
    try {
      const gallery = await db('gallery')
        .where({ is_published: true })
        .where('title', 'ilike', `%${query}%`)
        .limit(3);
      
      gallery.forEach(g => {
        results.push({
          type: 'gallery',
          title: g.title,
          description: g.description || '',
          url: `/gallery/${g.id}`,
          icon: '🖼️',
        });
      });
    } catch (err) {}
    
    logger.info('Search performed', {
      query: q,
      resultsCount: results.length,
    });
    
    res.json({
      success: true,
      results,
      query: q,
    });
  } catch (error) {
    logger.error('Error performing search', {
      error: error.message,
      stack: error.stack,
      query: req.query.q,
    });
    
    res.status(500).json({
      success: false,
      message: 'Ошибка при выполнении поиска',
      results: [],
    });
  }
};

// ============================================
// СТРАНИЦА 404 (NOT FOUND)
// ============================================
exports.notFound = (req, res) => {
  res.status(404).render('pages/errors/404', {
    title: 'Страница не найдена | AutoTeamVologda',
    metaDescription: 'К сожалению, запрашиваемая страница не найдена. Вернитесь на главную или воспользуйтесь поиском.',
    metaRobots: 'noindex, follow',
    requestedUrl: req.originalUrl,
  });
};

// ============================================
// ТЕСТОВАЯ СТРАНИЦА КОМПОНЕНТОВ
// ============================================
exports.components = (req, res) => {
  res.render('pages/components/index', {
    title: 'UI Components | AutoTeamVologda',
    metaDescription: 'Демонстрация UI-компонентов дизайн-системы AutoTeamVologda',
    metaRobots: 'noindex, nofollow', // Не индексировать тестовую страницу
  });
};