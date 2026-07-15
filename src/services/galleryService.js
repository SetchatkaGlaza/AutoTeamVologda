// src/services/galleryService.js
const db = require('../db/knex');
const { logger } = require('../utils/logger');

class GalleryService {
  /**
   * Получить все категории
   */
  async getCategories(onlyActive = true) {
    const query = db('gallery_categories').orderBy('sort_order', 'asc');
    
    if (onlyActive) {
      query.where({ is_active: true });
    }
    
    return query;
  }
  
  /**
   * Получить категорию по slug
   */
  async getCategoryBySlug(slug) {
    return db('gallery_categories').where({ slug }).first();
  }
  
  /**
   * Получить опубликованные работы с пагинацией и фильтрацией
   */
  async getPublished({ 
    page = 1, 
    limit = 12, 
    categoryId = null,
    serviceId = null,
    featured = null 
  } = {}) {
    // Базовый запрос без select, чтобы использовать его и для count, и для данных
    const baseQuery = db('gallery')
      .leftJoin('gallery_categories', 'gallery.category_id', 'gallery_categories.id')
      .where({ 'gallery.is_published': true });
    
    if (categoryId) {
      baseQuery.where({ 'gallery.category_id': categoryId });
    }
    
    if (serviceId) {
      baseQuery.where({ 'gallery.service_id': serviceId });
    }
    
    if (featured !== null) {
      baseQuery.where({ 'gallery.is_featured': featured });
    }
    
    // Получаем общее количество (clearSelect() убирает gallery.*, чтобы не было ошибки GROUP BY)
    const countResult = await baseQuery.clone().clearSelect().count('gallery.id as count').first();
    const total = parseInt(countResult.count) || 0;
    
    // Пагинация
    const offset = (page - 1) * limit;
    
    const works = await baseQuery
      .select('gallery.*', 'gallery_categories.name as category_name', 'gallery_categories.slug as category_slug')
      .orderBy('gallery.is_featured', 'desc')
      .orderBy('gallery.created_at', 'desc')
      .limit(limit)
      .offset(offset);
    
    // Получаем изображения для каждой работы
    for (const work of works) {
      work.images = await this.getImagesByGalleryId(work.id);
    }
    
    return {
      works,
      pagination: {
        current: page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }
  
  /**
   * Получить работу по slug с изображениями
   */
  async findBySlug(slug) {
    const work = await db('gallery')
      .select('gallery.*', 'gallery_categories.name as category_name', 'gallery_categories.slug as category_slug')
      .leftJoin('gallery_categories', 'gallery.category_id', 'gallery_categories.id')
      .where({ 'gallery.slug': slug, 'gallery.is_published': true })
      .first();
    
    if (work) {
      work.images = await this.getImagesByGalleryId(work.id);
      
      // Увеличиваем счетчик просмотров
      await db('gallery').where({ id: work.id }).increment('views_count', 1);
    }
    
    return work;
  }
  
  /**
   * Получить работу по ID
   */
  async findById(id) {
    const work = await db('gallery').where({ id }).first();
    
    if (work) {
      work.images = await this.getImagesByGalleryId(work.id);
    }
    
    return work;
  }
  
  /**
   * Получить изображения для работы
   */
  async getImagesByGalleryId(galleryId) {
    const images = await db('gallery_images')
      .where({ gallery_id: galleryId })
      .orderBy('image_type', 'asc') // Сначала before, потом after
      .orderBy('sort_order', 'asc');
    
    // Группируем по типу
    const grouped = {
      before: images.filter(img => img.image_type === 'before'),
      after: images.filter(img => img.image_type === 'after'),
    };
    
    return grouped;
  }
  
  /**
   * Создать новую работу
   */
  async create(workData) {
    const [work] = await db('gallery')
      .insert({
        ...workData,
        is_published: workData.is_published || false,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Gallery work created', {
      workId: work.id,
      title: work.title,
      categoryId: work.category_id,
    });
    
    return work;
  }
  
  /**
   * Добавить изображение к работе
   */
  async addImage(galleryId, imageData) {
    const [image] = await db('gallery_images')
      .insert({
        gallery_id: galleryId,
        ...imageData,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Gallery image added', {
      imageId: image.id,
      galleryId,
      imageType: imageData.image_type,
    });
    
    return image;
  }
  
  /**
   * Обновить работу
   */
  async update(id, workData) {
    const [work] = await db('gallery')
      .where({ id })
      .update({
        ...workData,
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Gallery work updated', { workId: id });
    
    return work;
  }
  
  /**
   * Опубликовать работу
   */
  async publish(id) {
    const [work] = await db('gallery')
      .where({ id })
      .update({
        is_published: true,
        published_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Gallery work published', { workId: id });
    
    return work;
  }
  
  /**
   * Скрыть работу
   */
  async unpublish(id) {
    const [work] = await db('gallery')
      .where({ id })
      .update({
        is_published: false,
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('Gallery work unpublished', { workId: id });
    
    return work;
  }
  
  /**
   * Удалить работу (и все связанные изображения)
   */
  async delete(id) {
    const deleted = await db('gallery').where({ id }).del();
    
    if (!deleted) {
      throw new Error('Работа не найдена');
    }
    
    logger.warn('Gallery work deleted', { workId: id });
    
    return { success: true };
  }
  
  /**
   * Удалить изображение
   */
  async deleteImage(imageId) {
    const deleted = await db('gallery_images').where({ id: imageId }).del();
    
    if (!deleted) {
      throw new Error('Изображение не найдено');
    }
    
    logger.warn('Gallery image deleted', { imageId });
    
    return { success: true };
  }
  
  /**
   * Получить избранные работы (для главной страницы)
   */
  async getFeatured(limit = 6) {
    const works = await db('gallery')
      .select('gallery.*', 'gallery_categories.name as category_name')
      .leftJoin('gallery_categories', 'gallery.category_id', 'gallery_categories.id')
      .where({ 
        'gallery.is_published': true,
        'gallery.is_featured': true 
      })
      .orderBy('gallery.created_at', 'desc')
      .limit(limit);
    
    // Получаем изображения для каждой работы
    for (const work of works) {
      work.images = await this.getImagesByGalleryId(work.id);
    }
    
    return works;
  }
  
  /**
   * Получить последние опубликованные работы
   */
  async getRecent(limit = 6) {
    const works = await db('gallery')
      .select('gallery.*', 'gallery_categories.name as category_name')
      .leftJoin('gallery_categories', 'gallery.category_id', 'gallery_categories.id')
      .where({ 'gallery.is_published': true })
      .orderBy('gallery.created_at', 'desc')
      .limit(limit);
    
    // Получаем изображения для каждой работы
    for (const work of works) {
      work.images = await this.getImagesByGalleryId(work.id);
    }
    
    return works;
  }
  
  /**
   * Получить статистику галереи
   */
  async getStats() {
    const stats = {
      total: 0,
      published: 0,
      unpublished: 0,
      totalViews: 0,
      byCategory: {},
    };
    
    // Общее количество
    const totalResult = await db('gallery').count('id as count').first();
    stats.total = parseInt(totalResult.count) || 0;
    
    // По статусу публикации
    const publishedResult = await db('gallery')
      .where({ is_published: true })
      .count('id as count')
      .first();
    stats.published = parseInt(publishedResult.count) || 0;
    stats.unpublished = stats.total - stats.published;
    
    // Общее количество просмотров
    const viewsResult = await db('gallery')
      .sum('views_count as total')
      .first();
    stats.totalViews = parseInt(viewsResult.total) || 0;
    
    // По категориям
    const categoryStats = await db('gallery')
      .select('gallery_categories.name')
      .count('gallery.id as count')
      .leftJoin('gallery_categories', 'gallery.category_id', 'gallery_categories.id')
      .where({ 'gallery.is_published': true })
      .groupBy('gallery_categories.name');
    
    categoryStats.forEach(stat => {
      if (stat.name) {
        stats.byCategory[stat.name] = parseInt(stat.count);
      }
    });
    
    return stats;
  }
}

module.exports = new GalleryService();