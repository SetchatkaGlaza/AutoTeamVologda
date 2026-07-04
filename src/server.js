// src/server.js
const config = require('./config/env');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const testConnection = require('./db/test-connection');
const { errorLogger } = require('./utils/logger');
const { sessionPool } = require('./middlewares/session');
const { 
  notFoundHandler, 
  errorHandler,
  handleUncaughtException,
  handleUnhandledRejection 
} = require('./middlewares/errorHandler');
const { checkSessionExpiry, addUserInfoToLocals } = require('./middlewares/auth');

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

// Middleware проверки истечения сессии (для всех маршрутов)
app.use(checkSessionExpiry);

// Middleware добавления информации о пользователе в locals
app.use(addUserInfoToLocals);

// ============================================
// ТЕСТОВЫЕ МАРШРУТЫ ДЛЯ ПРОВЕРКИ АУТЕНТИФИКАЦИИ
// (должны быть ДО подключения роутеров!)
// ============================================

// Тест: защищенный маршрут (требует авторизации)
app.get('/test-auth', (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      success: false,
      message: 'Не авторизован',
      hint: 'Перейдите на /admin/login и войдите с email: admin@autoteamvologda.ru, password: admin123',
    });
  }
  
  res.json({
    success: true,
    message: 'Вы авторизованы!',
    user: {
      id: req.session.userId,
      email: req.session.userEmail,
      role: req.session.userRole,
      isAdmin: req.session.isAdmin,
      loginTime: new Date(req.session.loginTime).toISOString(),
    },
    sessionId: req.sessionID,
  });
});

// Тест: принудительный logout
app.get('/test-logout', (req, res) => {
  if (req.session) {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({
          success: false,
          message: 'Ошибка при выходе',
        });
      }
      
      res.json({
        success: true,
        message: 'Вы успешно вышли из системы',
      });
    });
  } else {
    res.json({
      success: true,
      message: 'Сессия уже пуста',
    });
  }
});

// ============================================
// ПОДКЛЮЧЕНИЕ РОУТЕРОВ
// ============================================

// API routes
app.use('/api', apiRoutes);

// Admin routes
app.use('/admin', adminRoutes);

// Public routes
app.use('/', publicRoutes);

// ============================================
// ОБРАБОТЧИКИ ОШИБОК (в самом конце!)
// ============================================

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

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
      console.log(`║  ⚠️  Errors:   ✅ Centralized Handler          ║`);
      console.log(`║  🔑 Auth:     ✅ requireAdmin Middleware      ║`);
      console.log('╚══════════════════════════════════════════════╝');
      console.log('');
    });
    
    // Обработка необработанных исключений
    process.on('unhandledRejection', (err) => handleUnhandledRejection(err, server));
    process.on('uncaughtException', handleUncaughtException);
    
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