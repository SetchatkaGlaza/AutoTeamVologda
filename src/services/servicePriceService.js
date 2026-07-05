// src/services/servicePriceService.js
const db = require('../db/knex');
const { logger } = require('../utils/logger');

class ServicePriceService {
  /**
   * Получить все прайсы для услуги
   */
  async getByServiceId(serviceId, onlyActive = true) {
    const query = db('service_prices')
      .where({ service_id: serviceId })
      .orderBy('sort_order', 'asc')
      .orderBy('work_name', 'asc');
    
    if (onlyActive) {
      query.where({ is_active: true });
    }
    
    return query;
  }
  
  /**
   * Получить прайс по ID
   */
  async findById(id) {
    return db('service_prices').where({ id }).first();
  }
  
  /**
   * Создать новый прайс
   */
  async create(priceData) {
    const [price] = await db('service_prices')
      .insert({
        ...priceData,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Service price created', {
      priceId: price.id,
      serviceId: price.service_id,
      workName: price.work_name,
    });
    
    return price;
  }
  
  /**
   * Обновить прайс
   */
  async update(id, priceData) {
    const [price] = await db('service_prices')
      .where({ id })
      .update({
        ...priceData,
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Service price updated', {
      priceId: id,
      workName: price.work_name,
    });
    
    return price;
  }
  
  /**
   * Мягкое удаление прайса
   */
  async softDelete(id) {
    await db('service_prices')
      .where({ id })
      .update({
        is_active: false,
        updated_at: new Date(),
      });
    
    logger.info('Service price soft deleted', { priceId: id });
    
    return { success: true };
  }
  
  /**
   * Проверить уникальность работы в рамках услуги
   */
  async isWorkNameUnique(serviceId, workName, excludeId = null) {
    const query = db('service_prices')
      .where({ service_id: serviceId, work_name: workName });
    
    if (excludeId) {
      query.whereNot({ id: excludeId });
    }
    
    const existing = await query.first();
    return !existing;
  }
  
  /**
   * Получить минимальную и максимальную цену для услуги
   */
  async getPriceRange(serviceId) {
    const result = await db('service_prices')
      .where({ service_id: serviceId, is_active: true })
      .min('price_min as min')
      .max('price_max as max')
      .first();
    
    return {
      min: result.min || 0,
      max: result.max || result.min || 0,
    };
  }
}

module.exports = new ServicePriceService();