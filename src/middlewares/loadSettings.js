// src/middlewares/loadSettings.js
const settingsService = require('../services/settingsService');
const { logger } = require('../utils/logger');

/**
 * Middleware для загрузки глобальных настроек сайта
 * и передачи их во все EJS-шаблоны через res.locals
 */
const loadSettings = async (req, res, next) => {
  try {
    // Получаем все настройки (с кэшированием)
    const settings = await settingsService.getAll();
    
    // Передаем в res.locals, чтобы они были доступны во всех шаблонах
    res.locals.settings = settings;
    
    // Также добавляем часто используемые настройки отдельно для удобства
    res.locals.siteName = settings.site_name || 'AutoTeamVologda';
    res.locals.sitePhone = settings.site_phone || '+7 (999) 790-90-91';
    res.locals.sitePhoneRaw = settings.site_phone_raw || '+79997909091';
    res.locals.siteEmail = settings.site_email || 'info@autoteamvologda.ru';
    res.locals.siteAddress = settings.site_address || 'г. Вологда, ул. Саммера, д. 70';
    res.locals.workHours = settings.work_hours || 'Пн-Вс: 09:00 - 21:00';
    res.locals.vkUrl = settings.vk_url || 'https://vk.com/autoteamvologda';
    
    next();
  } catch (error) {
    // При ошибке загрузки настроек - не прерываем запрос,
    // просто используем значения по умолчанию
    logger.error('Failed to load site settings', {
      error: error.message,
      stack: error.stack,
    });
    
    res.locals.settings = {};
    res.locals.siteName = 'AutoTeamVologda';
    res.locals.sitePhone = '+7 (999) 790-90-91';
    res.locals.sitePhoneRaw = '+79997909091';
    res.locals.siteEmail = 'info@autoteamvologda.ru';
    res.locals.siteAddress = 'г. Вологда, ул. Саммера, д. 70';
    res.locals.workHours = 'Пн-Вс: 09:00 - 21:00';
    res.locals.vkUrl = 'https://vk.com/autoteamvologda';
    
    next();
  }
};

// ВАЖНО: Экспортируем именно функцию, а не объект!
module.exports = loadSettings;