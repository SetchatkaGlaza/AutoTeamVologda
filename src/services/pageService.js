// src/services/pageService.js
const db = require('../db/knex');
const { logger } = require('../utils/logger');

class PageService {
  /**
   * Получить страницу по slug
   */
  async findBySlug(slug) {
    return db('pages')
      .where({ slug, is_published: true })
      .first();
  }
  
  /**
   * Получить все страницы (для админки)
   */
  async getAll(includeUnpublished = false) {
    const query = db('pages').orderBy('title', 'asc');
    
    if (!includeUnpublished) {
      query.where({ is_published: true });
    }
    
    return query;
  }
  
  /**
   * Получить страницу по ID
   */
  async findById(id) {
    return db('pages').where({ id }).first();
  }
  
  /**
   * Создать новую страницу
   */
  async create(pageData) {
    const [page] = await db('pages')
      .insert({
        ...pageData,
        is_published: pageData.is_published !== false,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Page created', {
      pageId: page.id,
      slug: page.slug,
      title: page.title,
    });
    
    return page;
  }
  
  /**
   * Обновить страницу
   */
  async update(id, pageData) {
    const [page] = await db('pages')
      .where({ id })
      .update({
        ...pageData,
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Page updated', { pageId: id, slug: page.slug });
    
    return page;
  }
  
  /**
   * Удалить страницу
   */
  async delete(id) {
    const deleted = await db('pages').where({ id }).del();
    
    if (!deleted) {
      throw new Error('Страница не найдена');
    }
    
    logger.warn('Page deleted', { pageId: id });
    
    return { success: true };
  }
  
  /**
   * Проверить уникальность slug
   */
  async isSlugUnique(slug, excludeId = null) {
    const query = db('pages').where({ slug });
    
    if (excludeId) {
      query.whereNot({ id: excludeId });
    }
    
    const existing = await query.first();
    return !existing;
  }
}

module.exports = new PageService();