// src/services/adminLogService.js
const db = require('../db/knex');
const { logger } = require('../utils/logger');

class AdminLogService {
  /**
   * Записать действие администратора
   */
  async log({ userId, action, targetType = null, targetId = null, details = null, ipAddress = null, userAgent = null }) {
    try {
      const [logEntry] = await db('admin_logs')
        .insert({
          user_id: userId,
          action,
          target_type: targetType,
          target_id: targetId,
          details: details ? JSON.stringify(details) : null,
          ip_address: ipAddress,
          user_agent: userAgent,
          created_at: new Date(),
        })
        .returning('*');
      
      return logEntry;
    } catch (error) {
      // Логируем ошибку, но не прерываем основной процесс
      logger.error('Failed to write admin log', {
        error: error.message,
        action,
        userId,
      });
      
      return null;
    }
  }
  
  /**
   * Получить логи с пагинацией и фильтрацией
   */
  async getAll({ 
    page = 1, 
    limit = 50, 
    userId = null, 
    action = null,
    targetType = null,
    dateFrom = null,
    dateTo = null
  } = {}) {
    const query = db('admin_logs')
      .select('admin_logs.*', 'users.email as user_email', 'users.name as user_name')
      .leftJoin('users', 'admin_logs.user_id', 'users.id');
    
    // Фильтры
    if (userId) query.where({ 'admin_logs.user_id': userId });
    if (action) query.where({ 'admin_logs.action': action });
    if (targetType) query.where({ 'admin_logs.target_type': targetType });
    if (dateFrom) query.where('admin_logs.created_at', '>=', dateFrom);
    if (dateTo) query.where('admin_logs.created_at', '<=', dateTo);
    
    // Общее количество
    const countResult = await query.clone().count('admin_logs.id as count').first();
    const total = parseInt(countResult.count) || 0;
    
    // Пагинация
    const offset = (page - 1) * limit;
    
    const logs = await query
      .orderBy('admin_logs.created_at', 'desc')
      .limit(limit)
      .offset(offset);
    
    return {
      logs,
      pagination: {
        current: page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  
  /**
   * Получить последние N логов (для дашборда)
   */
  async getRecent(limit = 10) {
    return db('admin_logs')
      .select('admin_logs.*', 'users.email as user_email')
      .leftJoin('users', 'admin_logs.user_id', 'users.id')
      .orderBy('admin_logs.created_at', 'desc')
      .limit(limit);
  }
  
  /**
   * Очистить старые логи (для обслуживания БД)
   */
  async cleanupOlderThan(days = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    const deleted = await db('admin_logs')
      .where('created_at', '<', cutoffDate)
      .del();
    
    logger.info('Old admin logs cleaned up', { deletedCount: deleted, days });
    
    return { deleted };
  }
  
  /**
   * Получить статистику по действиям
   */
  async getStats() {
    const actionStats = await db('admin_logs')
      .select('action')
      .count('id as count')
      .groupBy('action')
      .orderBy('count', 'desc');
    
    const totalLogs = await db('admin_logs').count('id as count').first();
    
    const logsToday = await db('admin_logs')
      .whereRaw('created_at >= CURRENT_DATE')
      .count('id as count')
      .first();
    
    return {
      total: parseInt(totalLogs.count) || 0,
      today: parseInt(logsToday.count) || 0,
      byAction: actionStats,
    };
  }
}

module.exports = new AdminLogService();