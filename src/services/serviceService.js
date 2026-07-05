// src/services/serviceService.js
const db = require('../db/knex');
const { logger } = require('../utils/logger');

class ServiceService {
  /**
   * Получить все активные услуги (для публичной части)
   */
  async getAllActive() {
    return db('services')
      .where({ is_active: true })
      .orderBy('sort_order', 'asc')
      .orderBy('created_at', 'asc');
  }
  
  /**
   * Получить услугу по slug
   */
  async findBySlug(slug) {
    return db('services')
      .where({ slug, is_active: true })
      .first();
  }
  
  /**
   * Получить услугу по ID
   */
  async findById(id) {
    return db('services').where({ id }).first();
  }
  
  /**
   * Получить все услуги (для админки, включая неактивные)
   */
  async getAll(includeInactive = false) {
    const query = db('services').orderBy('sort_order', 'asc');
    
    if (!includeInactive) {
      query.where({ is_active: true });
    }
    
    return query;
  }
  
  /**
   * Создать новую услугу
   */
  async create(serviceData) {
    const [service] = await db('services')
      .insert({
        ...serviceData,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Service created', {
      serviceId: service.id,
      title: service.title,
      slug: service.slug,
    });
    
    return service;
  }
  
  /**
   * Обновить услугу
   */
  async update(id, serviceData) {
    const [service] = await db('services')
      .where({ id })
      .update({
        ...serviceData,
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Service updated', {
      serviceId: id,
      title: service.title,
    });
    
    return service;
  }
  
  /**
   * Мягкое удаление услуги (is_active = false)
   */
  async softDelete(id) {
    await db('services')
      .where({ id })
      .update({
        is_active: false,
        updated_at: new Date(),
      });
    
    logger.info('Service soft deleted', { serviceId: id });
    
    return { success: true };
  }
  
  /**
   * Физическое удаление услуги (использовать с осторожностью!)
   */
  async hardDelete(id) {
    await db('services').where({ id }).del();
    
    logger.warn('Service hard deleted', { serviceId: id });
    
    return { success: true };
  }
  
  /**
   * Проверить уникальность slug
   */
  async isSlugUnique(slug, excludeId = null) {
    const query = db('services').where({ slug });
    
    if (excludeId) {
      query.whereNot({ id: excludeId });
    }
    
    const existing = await query.first();
    return !existing;
  }
  
  /**
   * Генерация slug из заголовка (транслитерация)
   */
  generateSlug(title) {
    const translitMap = {
      'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd',
      'е': 'e', 'ё': 'e', 'ж': 'zh', 'з': 'z', 'и': 'i',
      'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n',
      'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't',
      'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts', 'ч': 'ch',
      'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '',
      'э': 'e', 'ю': 'yu', 'я': 'ya',
    };
    
    return title
      .toLowerCase()
      .split('')
      .map(char => translitMap[char] || char)
      .join('')
      .replace(/[^a-z0-9]+/g, '-') // Заменяем все не-алфавитные символы на дефис
      .replace(/^-+|-+$/g, '') // Убираем дефисы в начале и конце
      .replace(/-+/g, '-'); // Заменяем множественные дефисы на один
  }
}

module.exports = new ServiceService();