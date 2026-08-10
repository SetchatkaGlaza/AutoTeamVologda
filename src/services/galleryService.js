const knex = require('../db/knex');
const logger = require('../utils/logger');

class GalleryService {
  /**
   * Получить список опубликованных работ с пагинацией и фильтрацией
   */
  async getPublishedWorks({ page = 1, limit = 9, category = null } = {}) {
    try {
      const offset = (page - 1) * limit;
      
      let query = knex('gallery')
        .select(
          'gallery.*',
          'services.title as service_title',
          'services.slug as service_slug'
        )
        .leftJoin('services', 'gallery.service_id', 'services.id')
        .where('gallery.is_published', true)
        .orderBy('gallery.created_at', 'desc');
      
      // Фильтрация по категории (slug услуги)
      if (category && category !== 'all') {
        query = query.where('services.slug', category);
      }
      
      const works = await query.limit(limit).offset(offset);
      
      // Получаем изображения для каждой работы
      for (const work of works) {
        const images = await knex('gallery_images')
          .select('*')
          .where('gallery_id', work.id)
          .orderBy('sort_order', 'asc');
        
        // Группируем изображения по типу (before/after)
        work.images = {
          before: images.filter(img => img.image_type === 'before').map(img => ({
            id: img.id,
            file_path: img.image_url,
            file_path_thumb: img.image_url, // Используем web версию как thumbnail
            file_path_full: img.image_url,
            alt_text: img.alt_text
          })),
          after: images.filter(img => img.image_type === 'after').map(img => ({
            id: img.id,
            file_path: img.image_url,
            file_path_thumb: img.image_url,
            file_path_full: img.image_url,
            alt_text: img.alt_text
          }))
        };
        
        work.work_duration_days = work.duration_days;
        work.category_name = work.service_title;
      }
      
      // Получаем общее количество для пагинации
      let countQuery = knex('gallery')
        .where('gallery.is_published', true);
      
      if (category && category !== 'all') {
        countQuery = countQuery
          .leftJoin('services', 'gallery.service_id', 'services.id')
          .where('services.slug', category);
      }
      
      const totalCount = await countQuery.count('* as count').first();
      const totalItems = parseInt(totalCount.count);
      const totalPages = Math.ceil(totalItems / limit);
      const hasNext = page < totalPages;
      
      return {
        works,
        pagination: {
          currentPage: page,
          totalPages,
          totalItems,
          hasNext,
          hasPrev: page > 1
        }
      };
    } catch (error) {
      logger.error('GalleryService.getPublishedWorks error', { error: error.message });
      throw error;
    }
  }
  
  /**
   * Получить все активные услуги (для фильтров)
   */
  async getCategories() {
    try {
      const services = await knex('services')
        .select('id', 'title as name', 'slug')
        .where('is_active', true)
        .orderBy('sort_order', 'asc');
      
      // Добавляем иконки-эмодзи для визуального различия
      return services.map(service => ({
        ...service,
        icon: this.getServiceIcon(service.slug)
      }));
    } catch (error) {
      logger.error('GalleryService.getCategories error', { error: error.message });
      return [];
    }
  }
  
  /**
   * Получить работу по slug (для Lightbox)
   */
  async findBySlug(slug) {
    try {
      const work = await knex('gallery')
        .select(
          'gallery.*',
          'services.title as service_title',
          'services.slug as service_slug'
        )
        .leftJoin('services', 'gallery.service_id', 'services.id')
        .where('gallery.slug', slug)
        .where('gallery.is_published', true)
        .first();
      
      if (!work) return null;
      
      // Получаем изображения
      const images = await knex('gallery_images')
        .select('*')
        .where('gallery_id', work.id)
        .orderBy('sort_order', 'asc');
      
      work.images = {
        before: images.filter(img => img.image_type === 'before'),
        after: images.filter(img => img.image_type === 'after')
      };
      
      work.work_duration_days = work.duration_days;
      work.category_name = work.service_title;
      
      return work;
    } catch (error) {
      logger.error('GalleryService.findBySlug error', { error: error.message, slug });
      throw error;
    }
  }
  
  /**
   * Иконки для услуг (эмодзи)
   */
  getServiceIcon(slug) {
    const icons = {
      'pokraska': '🎨',
      'svarka': '⚡',
      'polirovka': '✨',
      'remont-bamperov': '🔧',
      'kuzovnoj-remont': '🛠️'
    };
    return icons[slug] || '🚗';
  }
}

module.exports = new GalleryService();