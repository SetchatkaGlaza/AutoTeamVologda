// src/controllers/authController.js
const bcrypt = require('bcrypt');
const db = require('../db/knex');
const { logger } = require('../utils/logger');

// ============================================
// СТРАНИЦА ВХОДА
// ============================================
exports.getLogin = (req, res) => {
  // Если уже авторизован, редирект на дашборд
  if (req.session && req.session.user) {
    return res.redirect('/admin');
  }

  res.render('admin/login', {
    title: 'Вход в админ-панель | ATV',
    // Берем токен из res.locals (установлен middleware) или из сессии
    csrfToken: res.locals.csrfToken || (req.session ? req.session.csrfToken : '') || '',
    error: null,
  });
};

// ============================================
// ОБРАБОТКА ВХОДА
// ============================================
exports.postLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Ищем пользователя по email
    const user = await db('users').where({ email: email.trim().toLowerCase() }).first();

    // 2. Универсальная ошибка (не раскрываем, что именно неверно: email или пароль)
    const genericError = 'Неверный логин или пароль';
    const currentCsrfToken = res.locals.csrfToken || (req.session ? req.session.csrfToken : '') || '';

    if (!user) {
      logger.warn('Failed login attempt: user not found', { email, ip: req.ip });
      return res.status(401).render('admin/login', {
        title: 'Вход в админ-панель | ATV',
        csrfToken: currentCsrfToken,
        error: genericError,
      });
    }

    // 3. Проверяем хеш пароля (12 раундов bcrypt)
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      logger.warn('Failed login attempt: invalid password', { email, ip: req.ip });
      return res.status(401).render('admin/login', {
        title: 'Вход в админ-панель | ATV',
        csrfToken: currentCsrfToken,
        error: genericError,
      });
    }

    // 4. Проверяем, активен ли пользователь
    if (user.is_active === false) {
      logger.warn('Failed login attempt: user inactive', { email, ip: req.ip });
      return res.status(403).render('admin/login', {
        title: 'Вход в админ-панель | ATV',
        csrfToken: currentCsrfToken,
        error: 'Учетная запись деактивирована. Обратитесь к суперадминистратору.',
      });
    }

    // 5. Успешный вход: создаем сессию
    req.session.user = {
      id: user.id,
      email: user.email,
      username: user.username || user.email.split('@')[0],
      role: user.role,
    };

    // Обновляем время последнего входа
    await db('users').where({ id: user.id }).update({ last_login: new Date() });

    logger.info('Successful login', { userId: user.id, email: user.email, ip: req.ip });

    // Редирект на дашборд
    res.redirect('/admin');

  } catch (error) {
    logger.error('Login error', { error: error.message, stack: error.stack });
    res.status(500).render('admin/login', {
      title: 'Вход в админ-панель | ATV',
      csrfToken: res.locals.csrfToken || (req.session ? req.session.csrfToken : '') || '',
      error: 'Произошла ошибка сервера. Попробуйте позже.',
    });
  }
};

// ============================================
// ВЫХОД ИЗ СИСТЕМЫ
// ============================================
exports.logout = (req, res) => {
  if (req.session) {
    const userEmail = req.session.user?.email;
    
    req.session.destroy((err) => {
      if (err) {
        logger.error('Session destruction error', { error: err.message });
      }
      logger.info('User logged out', { email: userEmail });
      
      // Очищаем куку сессии
      res.clearCookie('atv_admin_sid');
      res.redirect('/admin/login');
    });
  } else {
    res.redirect('/admin/login');
  }
};