// src/services/bookingService.js
const db = require('../db/knex');
const { logger } = require('../utils/logger');

class BookingService {
  /**
   * Создать новую заявку
   */
  async create(bookingData) {
    const [booking] = await db('bookings')
      .insert({
        ...bookingData,
        status: bookingData.status || 'new',
        source: bookingData.source || 'website',
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');
    
    logger.info('New booking created', {
      bookingId: booking.id,
      customerName: booking.customer_name,
      phone: booking.phone,
      serviceId: booking.service_id,
      source: booking.source,
    });
    
    return booking;
  }
  
  /**
   * Получить заявку по ID
   */
  async findById(id) {
    return db('bookings')
      .select('bookings.*', 'services.title as service_title')
      .leftJoin('services', 'bookings.service_id', 'services.id')
      .where('bookings.id', id)
      .first();
  }
  
  /**
   * Получить все заявки с фильтрацией и пагинацией
   */
  async getAll({ 
    page = 1, 
    limit = 20, 
    status = null, 
    search = null,
    sortBy = 'created_at',
    sortOrder = 'desc'
  } = {}) {
    const query = db('bookings')
      .select('bookings.*', 'services.title as service_title')
      .leftJoin('services', 'bookings.service_id', 'services.id');
    
    // Фильтр по статусу
    if (status) {
      query.where('bookings.status', status);
    }
    
    // Поиск по имени, телефону, модели авто
    if (search) {
      query.where(function() {
        this.where('bookings.customer_name', 'ilike', `%${search}%`)
            .orWhere('bookings.phone', 'ilike', `%${search}%`)
            .orWhere('bookings.car_model', 'ilike', `%${search}%`);
      });
    }
    
    // Получаем общее количество для пагинации
    const countResult = await query.clone().count('bookings.id as count').first();
    const total = parseInt(countResult.count) || 0;
    
    // Сортировка
    const allowedSortFields = ['created_at', 'customer_name', 'status', 'desired_date'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'created_at';
    const safeSortOrder = sortOrder === 'asc' ? 'asc' : 'desc';
    
    // Пагинация
    const offset = (page - 1) * limit;
    
    const bookings = await query
      .orderBy(`bookings.${safeSortBy}`, safeSortOrder)
      .limit(limit)
      .offset(offset);
    
    return {
      bookings,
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
   * Обновить статус заявки
   */
  async updateStatus(id, status, adminComment = null) {
    const allowedStatuses = ['new', 'contacted', 'confirmed', 'completed', 'cancelled'];
    
    if (!allowedStatuses.includes(status)) {
      throw new Error(`Недопустимый статус: ${status}`);
    }
    
    const updateData = {
      status,
      updated_at: new Date(),
    };
    
    if (adminComment !== null) {
      updateData.admin_comment = adminComment;
    }
    
    const [booking] = await db('bookings')
      .where({ id })
      .update(updateData)
      .returning('*');
    
    if (!booking) {
      throw new Error('Заявка не найдена');
    }
    
    logger.info('Booking status updated', {
      bookingId: id,
      newStatus: status,
    });
    
    return booking;
  }
  
  /**
   * Обновить данные заявки
   */
  async update(id, bookingData) {
    const [booking] = await db('bookings')
      .where({ id })
      .update({
        ...bookingData,
        updated_at: new Date(),
      })
      .returning('*');
    
    if (!booking) {
      throw new Error('Заявка не найдена');
    }
    
    logger.info('Booking updated', { bookingId: id });
    
    return booking;
  }
  
  /**
   * Удалить заявку (физическое удаление — только для админа)
   */
  async delete(id) {
    const deleted = await db('bookings').where({ id }).del();
    
    if (!deleted) {
      throw new Error('Заявка не найдена');
    }
    
    logger.warn('Booking deleted', { bookingId: id });
    
    return { success: true };
  }
  
  /**
   * Получить статистику для дашборда
   */
  async getStats() {
    const stats = {
      new: 0,
      contacted: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
      total: 0,
      monthBookings: 0,
    };
    
    // Статистика по статусам
    const statusStats = await db('bookings')
      .select('status')
      .count('id as count')
      .groupBy('status');
    
    statusStats.forEach(s => {
      stats[s.status] = parseInt(s.count);
      stats.total += parseInt(s.count);
    });
    
    // Заявки за текущий месяц
    const monthResult = await db('bookings')
      .whereRaw("created_at >= date_trunc('month', CURRENT_DATE)")
      .count('id as count')
      .first();
    
    stats.monthBookings = parseInt(monthResult.count) || 0;
    
    return stats;
  }
  
  /**
   * Получить последние заявки (для дашборда)
   */
  async getRecent(limit = 5) {
    return db('bookings')
      .select('bookings.*', 'services.title as service_title')
      .leftJoin('services', 'bookings.service_id', 'services.id')
      .orderBy('bookings.created_at', 'desc')
      .limit(limit);
  }
  
  /**
   * Экспорт заявок в CSV (для админки)
   */
  async exportToCSV(dateFrom = null, dateTo = null) {
    const query = db('bookings')
      .select('bookings.*', 'services.title as service_title')
      .leftJoin('services', 'bookings.service_id', 'services.id');
    
    if (dateFrom) {
      query.where('bookings.created_at', '>=', dateFrom);
    }
    
    if (dateTo) {
      query.where('bookings.created_at', '<=', dateTo);
    }
    
    const bookings = await query.orderBy('bookings.created_at', 'desc');
    
    // Формируем CSV
    const headers = [
      'ID', 'Дата', 'Имя', 'Телефон', 'Email', 'Услуга', 
      'Авто', 'Дата записи', 'Время', 'Статус', 'Источник', 'Комментарий'
    ];
    
    const rows = bookings.map(b => [
      b.id,
      new Date(b.created_at).toLocaleString('ru-RU'),
      b.customer_name,
      b.phone,
      b.email || '',
      b.service_title || '',
      b.car_model || '',
      b.desired_date || '',
      b.desired_time_slot || '',
      b.status,
      b.source,
      (b.comment || '').replace(/[\n\r]/g, ' '),
    ]);
    
    const csvContent = [
      headers.join(';'),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(';'))
    ].join('\n');
    
    return csvContent;
  }
  
  /**
   * Проверить, есть ли недавние заявки с этого IP (защита от спама)
   */
  async hasRecentBookingFromIP(ipAddress, minutes = 10) {
    const result = await db('bookings')
      .where('ip_address', ipAddress)
      .whereRaw(`created_at > NOW() - INTERVAL '${minutes} minutes'`)
      .count('id as count')
      .first();
    
    return parseInt(result.count) > 0;
  }
}

module.exports = new BookingService();