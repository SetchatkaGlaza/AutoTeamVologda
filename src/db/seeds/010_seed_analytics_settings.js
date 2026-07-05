// src/db/seeds/010_seed_analytics_settings.js
exports.seed = async function(knex) {
  // Добавляем настройки аналитики и верификации (без удаления существующих)
  await knex('settings').insert([
    // ============================================
    // ГРУППА: analytics (Аналитика)
    // ============================================
    {
      key: 'yandex_webmaster_verification',
      value: '',
      type: 'string',
      group: 'analytics',
      description: 'Код верификации Яндекс.Вебмастер (meta-тег)',
      updated_at: new Date(),
    },
    {
      key: 'google_search_console_verification',
      value: '',
      type: 'string',
      group: 'analytics',
      description: 'Код верификации Google Search Console',
      updated_at: new Date(),
    },
    {
      key: 'yandex_metrika_counter_id',
      value: '',
      type: 'string',
      group: 'analytics',
      description: 'ID счётчика Яндекс.Метрики (число)',
      updated_at: new Date(),
    },
    {
      key: 'yandex_metrika_webvisor',
      value: 'true',
      type: 'boolean',
      group: 'analytics',
      description: 'Включить Вебвизор в Яндекс.Метрике',
      updated_at: new Date(),
    },
    {
      key: 'google_analytics_id',
      value: '',
      type: 'string',
      group: 'analytics',
      description: 'ID Google Analytics 4 (G-XXXXXXXXXX)',
      updated_at: new Date(),
    },
    
    // ============================================
    // ГРУППА: notifications (Уведомления)
    // ============================================
    {
      key: 'notification_email_enabled',
      value: 'true',
      type: 'boolean',
      group: 'notifications',
      description: 'Включить email-уведомления о новых заявках',
      updated_at: new Date(),
    },
    {
      key: 'notification_email_to',
      value: 'info@autoteamvologda.ru',
      type: 'string',
      group: 'notifications',
      description: 'Email для получения уведомлений',
      updated_at: new Date(),
    },
    {
      key: 'notification_telegram_enabled',
      value: 'false',
      type: 'boolean',
      group: 'notifications',
      description: 'Включить Telegram-уведомления',
      updated_at: new Date(),
    },
    {
      key: 'notification_telegram_chat_id',
      value: '',
      type: 'string',
      group: 'notifications',
      description: 'Telegram Chat ID для уведомлений',
      updated_at: new Date(),
    },
    
    // ============================================
    // ГРУППА: site (Общие настройки сайта)
    // ============================================
    {
      key: 'site_maintenance_mode',
      value: 'false',
      type: 'boolean',
      group: 'site',
      description: 'Режим технического обслуживания (скрывает сайт от посетителей)',
      updated_at: new Date(),
    },
    {
      key: 'site_maintenance_message',
      value: 'Сайт временно недоступен. Мы скоро вернёмся!',
      type: 'string',
      group: 'site',
      description: 'Сообщение в режиме обслуживания',
      updated_at: new Date(),
    },
    {
      key: 'site_favicon',
      value: '/images/favicon.ico',
      type: 'string',
      group: 'site',
      description: 'Путь к favicon',
      updated_at: new Date(),
    },
    {
      key: 'site_og_image',
      value: '/images/og-default.jpg',
      type: 'string',
      group: 'site',
      description: 'Изображение по умолчанию для Open Graph',
      updated_at: new Date(),
    },
    
    // ============================================
    // ГРУППА: booking (Дополнительные настройки записи)
    // ============================================
    {
      key: 'booking_auto_response',
      value: 'true',
      type: 'boolean',
      group: 'booking',
      description: 'Автоматический ответ клиенту после отправки заявки',
      updated_at: new Date(),
    },
    {
      key: 'booking_auto_response_text',
      value: 'Спасибо за вашу заявку! Мы свяжемся с вами в течение 15 минут в рабочее время.',
      type: 'string',
      group: 'booking',
      description: 'Текст автоматического ответа',
      updated_at: new Date(),
    },
    {
      key: 'booking_working_hours_only',
      value: 'false',
      type: 'boolean',
      group: 'booking',
      description: 'Принимать заявки только в рабочее время',
      updated_at: new Date(),
    },
  ]).onConflict('key').ignore();
  
  console.log('✅ Seed: настройки аналитики и уведомлений добавлены');
  console.log('   • 5 настроек аналитики');
  console.log('   • 4 настройки уведомлений');
  console.log('   • 4 настройки сайта');
  console.log('   • 3 настройки записи');
  console.log('   Всего добавлено: 16 настроек');
};