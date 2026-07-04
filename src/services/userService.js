// src/services/userService.js
const bcrypt = require('bcrypt');
const db = require('../db/knex');
const config = require('../config/env');
const { logger } = require('../utils/logger');

class UserService {
  /**
   * Поиск пользователя по email
   */
  async findByEmail(email) {
    return db('users')
      .where({ email: email.toLowerCase().trim() })
      .first();
  }
  
  /**
   * Поиск пользователя по ID
   */
  async findById(id) {
    return db('users').where({ id }).first();
  }
  
  /**
   * Проверка пароля
   */
  async verifyPassword(plainPassword, passwordHash) {
    return bcrypt.compare(plainPassword, passwordHash);
  }
  
  /**
   * Аутентификация пользователя
   */
  async authenticate(email, password) {
    const user = await this.findByEmail(email);
    
    if (!user) {
      logger.warn('Authentication failed: user not found', { email });
      return { success: false, error: 'Неверный email или пароль' };
    }
    
    if (!user.is_active) {
      logger.warn('Authentication failed: user is inactive', { email });
      return { success: false, error: 'Аккаунт деактивирован' };
    }
    
    // Проверка блокировки из-за неудачных попыток
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      logger.warn('Authentication failed: account locked', { email });
      return { 
        success: false, 
        error: 'Аккаунт временно заблокирован. Попробуйте позже.' 
      };
    }
    
    // Проверка пароля
    const isValid = await this.verifyPassword(password, user.password_hash);
    
    if (!isValid) {
      // Увеличиваем счетчик неудачных попыток
      const attempts = user.login_attempts + 1;
      const updateData = { login_attempts: attempts };
      
      // Если 5 неудачных попыток — блокируем на 15 минут
      if (attempts >= 5) {
        updateData.locked_until = new Date(Date.now() + 15 * 60 * 1000);
        logger.warn('Account locked due to failed attempts', { 
          email, 
          attempts,
          lockedUntil: updateData.locked_until 
        });
      }
      
      await db('users').where({ id: user.id }).update(updateData);
      
      logger.warn('Authentication failed: wrong password', { 
        email, 
        attempts 
      });
      return { success: false, error: 'Неверный email или пароль' };
    }
    
    // Успешная аутентификация — сбрасываем счетчик
    await db('users').where({ id: user.id }).update({
      login_attempts: 0,
      locked_until: null,
      last_login_at: new Date(),
      updated_at: new Date(),
    });
    
    logger.info('User authenticated successfully', { 
      userId: user.id, 
      email: user.email 
    });
    
    // Возвращаем пользователя без пароля
    const { password_hash, ...userWithoutPassword } = user;
    return { success: true, user: userWithoutPassword };
  }
  
  /**
   * Смена пароля
   */
  async changePassword(userId, oldPassword, newPassword) {
    const user = await this.findById(userId);
    
    if (!user) {
      throw new Error('Пользователь не найден');
    }
    
    const isValid = await this.verifyPassword(oldPassword, user.password_hash);
    
    if (!isValid) {
      throw new Error('Неверный текущий пароль');
    }
    
    const newHash = await bcrypt.hash(newPassword, config.security.bcryptSaltRounds);
    
    await db('users').where({ id: userId }).update({
      password_hash: newHash,
      updated_at: new Date(),
    });
    
    logger.info('Password changed', { userId });
    return { success: true };
  }
  
  /**
   * Получение всех пользователей
   */
  async getAll() {
    return db('users')
      .select('id', 'email', 'name', 'role', 'is_active', 'last_login_at', 'created_at')
      .orderBy('created_at', 'desc');
  }
}

module.exports = new UserService();