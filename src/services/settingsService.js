// src/services/settingsService.js
const db = require('../db/knex');
const { logger } = require('../utils/logger');

class SettingsService {
  constructor() {
    this.cache = null;
    this.cacheExpiry = 0;
    this.CACHE_TTL = 5 * 60 * 1000; // 5 минут
  }
  
  /**
   * Получить все настройки (с кэшированием)
   */
  async getAll(forceRefresh = false) {
    const now = Date.now();
    
    // Возвращаем из кэша, если он актуален
    if (!forceRefresh && this.cache && now < this.cacheExpiry) {
      return this.cache;
    }
    
    try {
      const settings = await db('settings').select('*');
      
      // Преобразуем в объект { key: value }
      const settingsObj = {};
      settings.forEach(s => {
        let value = s.value;
        
        // Парсим значение в зависимости от типа
        switch (s.type) {
          case 'json':
            try { value = JSON.parse(s.value); } catch (e) { value = null; }
            break;
          case 'boolean':
            value = s.value === 'true';
            break;
          case 'number':
            value = parseFloat(s.value);
            break;
          default:
            // string - оставляем как есть
        }
        
        settingsObj[s.key] = value;
      });
      
      // Сохраняем в кэш
      this.cache = settingsObj;
      this.cacheExpiry = now + this.CACHE_TTL;
      
      return settingsObj;
    } catch (error) {
      logger.error('Error loading settings', { error: error.message });
      return {};
    }
  }
  
  /**
   * Получить одну настройку по ключу
   */
  async get(key) {
    const settings = await this.getAll();
    return settings[key] !== undefined ? settings[key] : null;
  }
  
  /**
   * Установить или обновить настройку
   */
  async set(key, value, type = 'string', group = 'general', description = null) {
    let serializedValue = value;
    
    // Сериализуем значение в зависимости от типа
    switch (type) {
      case 'json':
        serializedValue = JSON.stringify(value);
        break;
      case 'boolean':
        serializedValue = String(value);
        break;
      case 'number':
        serializedValue = String(value);
        break;
      default:
        serializedValue = String(value);
    }
    
    // Используем upsert (INSERT ... ON CONFLICT UPDATE)
    await db('settings')
      .insert({
        key,
        value: serializedValue,
        type,
        group,
        description,
        updated_at: new Date(),
      })
      .onConflict('key')
      .merge({
        value: serializedValue,
        type,
        group,
        description,
        updated_at: new Date(),
      });
    
    // Сбрасываем кэш
    this.invalidateCache();
    
    logger.info('Setting updated', { key, type, group });
    
    return { key, value };
  }
  
  /**
   * Установить несколько настроек сразу (batch update)
   */
  async setMany(settingsArray) {
    for (const setting of settingsArray) {
      await this.set(
        setting.key,
        setting.value,
        setting.type || 'string',
        setting.group || 'general',
        setting.description || null
      );
    }
    
    logger.info('Multiple settings updated', { count: settingsArray.length });
    
    return { success: true };
  }
  
  /**
   * Удалить настройку
   */
  async remove(key) {
    await db('settings').where({ key }).del();
    this.invalidateCache();
    
    logger.warn('Setting removed', { key });
    
    return { success: true };
  }
  
  /**
   * Получить настройки по группе
   */
  async getByGroup(group) {
    const settings = await db('settings')
      .where({ group })
      .select('*');
    
    const result = {};
    settings.forEach(s => {
      let value = s.value;
      switch (s.type) {
        case 'json':
          try { value = JSON.parse(s.value); } catch (e) { value = null; }
          break;
        case 'boolean':
          value = s.value === 'true';
          break;
        case 'number':
          value = parseFloat(s.value);
          break;
      }
      result[s.key] = value;
    });
    
    return result;
  }
  
  /**
   * Сбросить кэш
   */
  invalidateCache() {
    this.cache = null;
    this.cacheExpiry = 0;
  }
}

module.exports = new SettingsService();