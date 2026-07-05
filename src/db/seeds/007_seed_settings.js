// src/db/seeds/007_seed_settings.js
exports.seed = async function(knex) {
  // Очищаем существующие записи
  await knex('settings').del();
  
  // Вставляем базовые настройки сайта
  await knex('settings').insert([
    // ============================================
    // ГРУППА: contact (Контактная информация)
    // ============================================
    {
      key: 'site_phone',
      value: '+7 (999) 790-90-91',
      type: 'string',
      group: 'contact',
      description: 'Основной телефон для связи',
      updated_at: new Date(),
    },
    {
      key: 'site_phone_raw',
      value: '+79997909091',
      type: 'string',
      group: 'contact',
      description: 'Телефон без форматирования (для ссылок tel:)',
      updated_at: new Date(),
    },
    {
      key: 'site_email',
      value: 'info@autoteamvologda.ru',
      type: 'string',
      group: 'contact',
      description: 'Email для связи',
      updated_at: new Date(),
    },
    {
      key: 'site_address',
      value: 'г. Вологда, ул. Саммера, д. 70',
      type: 'string',
      group: 'contact',
      description: 'Физический адрес мастерской',
      updated_at: new Date(),
    },
    {
      key: 'work_hours',
      value: 'Пн-Вс: 09:00 - 21:00',
      type: 'string',
      group: 'contact',
      description: 'Режим работы',
      updated_at: new Date(),
    },
    {
      key: 'work_hours_start',
      value: '09:00',
      type: 'string',
      group: 'contact',
      description: 'Время открытия (для динамического статуса)',
      updated_at: new Date(),
    },
    {
      key: 'work_hours_end',
      value: '21:00',
      type: 'string',
      group: 'contact',
      description: 'Время закрытия (для динамического статуса)',
      updated_at: new Date(),
    },
    
    // ============================================
    // ГРУППА: maps (Карты и координаты)
    // ============================================
    {
      key: 'map_latitude',
      value: '59.2239',
      type: 'number',
      group: 'maps',
      description: 'Широта для Яндекс.Карт',
      updated_at: new Date(),
    },
    {
      key: 'map_longitude',
      value: '39.8847',
      type: 'number',
      group: 'maps',
      description: 'Долгота для Яндекс.Карт',
      updated_at: new Date(),
    },
    {
      key: 'map_zoom',
      value: '16',
      type: 'number',
      group: 'maps',
      description: 'Уровень зума карты по умолчанию',
      updated_at: new Date(),
    },
    
    // ============================================
    // ГРУППА: social (Социальные сети)
    // ============================================
    {
      key: 'vk_url',
      value: 'https://vk.com/autoteamvologda',
      type: 'string',
      group: 'social',
      description: 'Ссылка на группу ВКонтакте',
      updated_at: new Date(),
    },
    {
      key: 'telegram_url',
      value: '',
      type: 'string',
      group: 'social',
      description: 'Ссылка на Telegram-канал',
      updated_at: new Date(),
    },
    {
      key: 'whatsapp_number',
      value: '+79997909091',
      type: 'string',
      group: 'social',
      description: 'Номер для WhatsApp (без + и пробелов)',
      updated_at: new Date(),
    },
    
    // ============================================
    // ГРУППА: seo (SEO настройки)
    // ============================================
    {
      key: 'site_name',
      value: 'AutoTeamVologda',
      type: 'string',
      group: 'seo',
      description: 'Название сайта (для title по умолчанию)',
      updated_at: new Date(),
    },
    {
      key: 'site_description',
      value: 'Премиальное детейлинг-ателье в Вологде. Покраска, сварка, полировка и кузовной ремонт автомобилей.',
      type: 'string',
      group: 'seo',
      description: 'Описание сайта по умолчанию (meta description)',
      updated_at: new Date(),
    },
    {
      key: 'site_keywords',
      value: 'автосервис вологда, покраска авто, кузовной ремонт, полировка, сварка, ремонт бамперов',
      type: 'string',
      group: 'seo',
      description: 'Ключевые слова по умолчанию',
      updated_at: new Date(),
    },
    {
      key: 'yandex_metrika_id',
      value: '',
      type: 'string',
      group: 'seo',
      description: 'ID счетчика Яндекс.Метрики',
      updated_at: new Date(),
    },
    {
      key: 'google_analytics_id',
      value: '',
      type: 'string',
      group: 'seo',
      description: 'ID Google Analytics (G-XXXXXXXXXX)',
      updated_at: new Date(),
    },
    
    // ============================================
    // ГРУППА: booking (Настройки записи)
    // ============================================
    {
      key: 'booking_response_time',
      value: '15 минут',
      type: 'string',
      group: 'booking',
      description: 'Время ответа на заявку (для текстов)',
      updated_at: new Date(),
    },
    {
      key: 'booking_max_per_ip',
      value: '3',
      type: 'number',
      group: 'booking',
      description: 'Максимум заявок с одного IP за 10 минут',
      updated_at: new Date(),
    },
    
    // ============================================
    // ГРУППА: gallery (Настройки галереи)
    // ============================================
    {
      key: 'gallery_items_per_page',
      value: '12',
      type: 'number',
      group: 'gallery',
      description: 'Количество работ на странице галереи',
      updated_at: new Date(),
    },
    {
      key: 'watermark_opacity',
      value: '0.08',
      type: 'number',
      group: 'gallery',
      description: 'Прозрачность вотермарка (0-1)',
      updated_at: new Date(),
    },
  ]);
  
  console.log('✅ Seed: настройки сайта созданы');
  console.log('   • 7 контактных настроек');
  console.log('   • 3 настройки карт');
  console.log('   • 3 социальные сети');
  console.log('   • 5 SEO настроек');
  console.log('   • 2 настройки записи');
  console.log('   • 2 настройки галереи');
  console.log('   Всего: 22 настройки');
};