// src/server.js
const config = require('./config/env');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const testConnection = require('./db/test-connection');
const { errorLogger } = require('./utils/logger');
const { sessionPool } = require('./middlewares/session');

// Импортируем роутеры
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');
const apiRoutes = require('./routes/api');

const app = require('./app');

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Cookie parser
app.use(cookieParser());

// Статика
app.use(express.static(path.join(__dirname, '../public')));

// Глобальные переменные для EJS
app.use((req, res, next) => {
  res.locals.currentUrl = req.originalUrl;
  res.locals.isDev = config.isDev;
  res.locals.appUrl = config.appUrl;
  res.locals.currentYear = new Date().getFullYear();
  next();
});

// ============================================
// ПОДКЛЮЧЕНИЕ РОУТЕРОВ
// ============================================

// API routes (без CSRF-защиты, используется X-CSRF-Token)
app.use('/api', apiRoutes);

// Admin routes
app.use('/admin', adminRoutes);

// Public routes (должны быть последними)
app.use('/', publicRoutes);

// ============================================
// ОБРАБОТЧИКИ ОШИБОК
// ============================================

// 404 - Страница не найдена
app.use((req, res) => {
  res.status(404).render('pages/errors/404', {
    title: 'Страница не найдена',
    url: req.originalUrl,
  });
});

// 500 - Внутренняя ошибка сервера
app.use((err, req, res, next) => {
  errorLogger.error('Server error', {
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
  });
  
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).render('pages/errors/csrf-error', {
      title: 'Ошибка безопасности',
      message: 'Неверный CSRF-токен. Обновите страницу и попробуйте снова.',
    });
  }
  
  res.status(500).render('pages/errors/500', {
    title: 'Ошибка сервера',
    error: config.isDev ? err.message : 'Произошла внутренняя ошибка сервера',
  });
});

// ============================================
// ЗАПУСК СЕРВЕРА
// ============================================

async function startServer() {
  try {
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
      errorLogger.error('Database connection failed');
      console.error('');
      console.error('🛑 Сервер не может быть запущен без подключения к базе данных.');
      console.error('   Проверьте настройки PostgreSQL и файл .env');
      console.error('');
      process.exit(1);
    }
    
    const server = app.listen(config.port, () => {
      console.log('');
      console.log('╔══════════════════════════════════════════════╗');
      console.log('║   🚀 AutoTeamVologda (ATV) Server Started   ║');
      console.log('╠══════════════════════════════════════════════╣');
      console.log(`║  🌐 URL:      ${config.appUrl.padEnd(30)}║`);
      console.log(`║  🔌 Port:     ${String(config.port).padEnd(30)}║`);
      console.log(`║  📦 Env:      ${config.env.padEnd(30)}║`);
      console.log(`║  🗄️  Database:  ✅ Connected                  ║`);
      console.log(`║  📧 Email:    ${(config.email.enabled ? '✅ enabled' : '⚠️  disabled').padEnd(30)}║`);
      console.log(`║  💬 Telegram: ${(config.telegram.enabled ? '✅ enabled' : '⚠️  disabled').padEnd(30)}║`);
      console.log(`║  🔒 Security: ✅ Helmet + CORS + Rate Limit  ║`);
      console.log(`║  📝 Logging:  ✅ Winston (Console + Files)   ║`);
      console.log(`║  🔐 Sessions: ✅ PostgreSQL Store             ║`);
      console.log(`║  🛡️  CSRF:     ✅ Protection Enabled           ║`);
      console.log(`║  🛣️  Routes:   ✅ Public + Admin + API         ║`);
      console.log('╚══════════════════════════════════════════════╝');
      console.log('');
    });
    
    process.on('unhandledRejection', (err) => {
      errorLogger.error('Unhandled Rejection', {
        error: err.message,
        stack: err.stack,
      });
      console.error('❌ Unhandled Rejection:', err);
      server.close(() => process.exit(1));
    });
    
    process.on('uncaughtException', (err) => {
      errorLogger.error('Uncaught Exception', {
        error: err.message,
        stack: err.stack,
      });
      console.error('❌ Uncaught Exception:', err);
      server.close(() => process.exit(1));
    });
    
    process.on('SIGTERM', () => {
      console.log('🛑 SIGTERM received. Shutting down gracefully...');
      server.close(() => {
        sessionPool.end().then(() => {
          console.log('✅ Session pool closed');
          process.exit(0);
        });
      });
    });
    
  } catch (error) {
    errorLogger.error('Critical server startup error', {
      error: error.message,
      stack: error.stack,
    });
    console.error('❌ Критическая ошибка при запуске сервера:', error);
    process.exit(1);
  }
}

startServer();