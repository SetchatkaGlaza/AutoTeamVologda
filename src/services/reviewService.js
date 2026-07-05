// src/services/reviewService.js
const db = require('../db/knex');
const { logger } = require('../utils/logger');

class ReviewService {
  /**
   * Создать новый отзыв (требует модерации)
   */
  async create(reviewData) {
    // Валидация рейтинга
    if (reviewData.rating < 1 || reviewData.rating > 5) {
      throw new Error('Рейтинг должен быть от 1 до 5');
    }
    
    const [review] = await db('reviews')
      .insert({
        ...reviewData,
        is_published: false, // Все новые отзывы требуют модерации
        moderation_status: 'pending',
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('New review created (pending moderation)', {
      reviewId: review.id,
      customerName: review.customer_name,
      rating: review.rating,
    });
    
    return review;
  }
  
  /**
   * Получить опубликованные отзывы с пагинацией
   */
  async getPublished({ page = 1, limit = 10, rating = null } = {}) {
    const query = db('reviews')
      .where({ is_published: true });
    
    // Фильтр по рейтингу
    if (rating) {
      query.where({ rating: parseInt(rating) });
    }
    
    // Получаем общее количество
    const countResult = await query.clone().count('id as count').first();
    const total = parseInt(countResult.count) || 0;
    
    // Пагинация
    const offset = (page - 1) * limit;
    
    const reviews = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
    
    return {
      reviews,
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
   * Получить все отзывы для админки (включая неопубликованные)
   */
  async getAll({ 
    page = 1, 
    limit = 20, 
    moderationStatus = null,
    search = null 
  } = {}) {
    const query = db('reviews');
    
    // Фильтр по статусу модерации
    if (moderationStatus) {
      query.where({ moderation_status: moderationStatus });
    }
    
    // Поиск по имени или тексту
    if (search) {
      query.where(function() {
        this.where('customer_name', 'ilike', `%${search}%`)
            .orWhere('text', 'ilike', `%${search}%`);
      });
    }
    
    // Общее количество
    const countResult = await query.clone().count('id as count').first();
    const total = parseInt(countResult.count) || 0;
    
    // Пагинация
    const offset = (page - 1) * limit;
    
    const reviews = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);
    
    return {
      reviews,
      pagination: {
        current: page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  
  /**
   * Получить отзыв по ID
   */
  async findById(id) {
    return db('reviews').where({ id }).first();
  }
  
  /**
   * Одобрить отзыв (публикация)
   */
  async approve(id, adminId = null) {
    const [review] = await db('reviews')
      .where({ id })
      .update({
        is_published: true,
        moderation_status: 'approved',
        moderated_at: new Date(),
        moderated_by: adminId,
        updated_at: new Date(),
      })
      .returning('*');
    
    if (!review) {
      throw new Error('Отзыв не найден');
    }
    
    logger.info('Review approved', {
      reviewId: id,
      adminId,
    });
    
    return review;
  }
  
  /**
   * Отклонить отзыв
   */
  async reject(id, adminId = null) {
    const [review] = await db('reviews')
      .where({ id })
      .update({
        is_published: false,
        moderation_status: 'rejected',
        moderated_at: new Date(),
        moderated_by: adminId,
        updated_at: new Date(),
      })
      .returning('*');
    
    if (!review) {
      throw new Error('Отзыв не найден');
    }
    
    logger.info('Review rejected', {
      reviewId: id,
      adminId,
    });
    
    return review;
  }
  
  /**
   * Добавить ответ администратора на отзыв
   */
  async addResponse(id, adminResponse, adminId = null) {
    const [review] = await db('reviews')
      .where({ id })
      .update({
        admin_response: adminResponse,
        updated_at: new Date(),
      })
      .returning('*');
    
    if (!review) {
      throw new Error('Отзыв не найден');
    }
    
    logger.info('Admin response added to review', {
      reviewId: id,
      adminId,
    });
    
    return review;
  }
  
  /**
   * Удалить отзыв
   */
  async delete(id) {
    const deleted = await db('reviews').where({ id }).del();
    
    if (!deleted) {
      throw new Error('Отзыв не найден');
    }
    
    logger.warn('Review deleted', { reviewId: id });
    
    return { success: true };
  }
  
  /**
   * Получить статистику отзывов
   */
  async getStats() {
    const stats = {
      total: 0,
      published: 0,
      pending: 0,
      rejected: 0,
      averageRating: 0,
      ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
    
    // Общее количество и по статусам
    const statusStats = await db('reviews')
      .select('moderation_status')
      .count('id as count')
      .groupBy('moderation_status');
    
    statusStats.forEach(s => {
      if (s.moderation_status === 'approved') {
        stats.published = parseInt(s.count);
      } else if (s.moderation_status === 'pending') {
        stats.pending = parseInt(s.count);
      } else if (s.moderation_status === 'rejected') {
        stats.rejected = parseInt(s.count);
      }
      stats.total += parseInt(s.count);
    });
    
    // Средняя оценка (только опубликованные)
    const avgResult = await db('reviews')
      .where({ is_published: true })
      .avg('rating as avg')
      .first();
    
    stats.averageRating = parseFloat(avgResult.avg) || 0;
    
    // Распределение по оценкам (только опубликованные)
    const ratingStats = await db('reviews')
      .where({ is_published: true })
      .select('rating')
      .count('id as count')
      .groupBy('rating');
    
    ratingStats.forEach(r => {
      stats.ratingDistribution[r.rating] = parseInt(r.count);
    });
    
    return stats;
  }
  
  /**
   * Получить последние опубликованные отзывы (для главной страницы)
   */
  async getRecent(limit = 6) {
    return db('reviews')
      .where({ is_published: true })
      .orderBy('created_at', 'desc')
      .limit(limit);
  }
  
  /**
   * Увеличить счетчик "Полезно"
   */
  async incrementHelpful(id) {
    const [review] = await db('reviews')
      .where({ id })
      .increment('helpful_count', 1)
      .returning('*');
    
    return review;
  }
}

module.exports = new ReviewService();