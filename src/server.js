// src/server.js
const config = require('./config/env');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const testConnection = require('./db/test-connection');
const { errorLogger } = require('./utils/logger');
const { sessionPool } = require('./middlewares/session');

const app = require('./app');

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Cookie parser (нужен для сессий)
app.use(cookieParser());

// Статика
app.use(express.static(path.join(__dirname, '../public')));

// Глобальные переменные для EJS
app.use((req, res, next) => {
  res.locals.currentUrl = req.originalUrl;
  res.locals.isDev = config.isDev;
  res.locals.appUrl = config.appUrl;
  next();
});

// ============================================
// БАЗОВЫЕ МАРШРУТЫ
// ============================================

// Главная страница
app.get('/', (req, res) => {
  res.render('pages/home/index', {
    title: 'Главная | AutoTeamVologda',
  });
});

// ============================================
// ТЕСТОВЫЕ МАРШРУТЫ ДЛЯ ПРОВЕРКИ СЕССИЙ
// ============================================

// Установить тестовую сессию
app.get('/test-session/set', (req, res) => {
  req.session.testData = {
    message: 'Привет из сессии!',
    timestamp: new Date().toISOString(),
    visitCount: (req.session.testData?.visitCount || 0) + 1,
  };
  
  res.json({
    success: true,
    message: 'Сессия установлена',
    sessionData: req.session.testData,
    sessionId: req.sessionID,
  });
});

// Получить данные сессии
app.get('/test-session/get', (req, res) => {
  res.json({
    success: true,
    sessionId: req.sessionID,
    sessionData: req.session.testData || null,
    isAuthenticated: res.locals.isAuthenticated(),
    isAdmin: res.locals.isAdmin(),
    currentUser: res.locals.getCurrentUser(),
  });
});

// Очистить тестовую сессию
app.get('/test-session/clear', (req, res) => {
  delete req.session.testData;
  
  res.json({
    success: true,
    message: 'Сессия очищена',
  });
});

// ============================================
// ТЕСТОВЫЕ МАРШРУТЫ ДЛЯ ПРОВЕРКИ CSRF
// ============================================

// GET-запрос: показываем форму с CSRF-токеном
app.get('/test-csrf', (req, res) => {
  res.render('pages/test-csrf', {
    title: 'Тест CSRF-защиты',
    csrfToken: res.locals.csrfToken,
  });
});

// POST-запрос: обрабатываем форму (CSRF проверяется автоматически)
app.post('/test-csrf', (req, res) => {
  // Безопасно извлекаем данные из body
  const testField = req.body?.testField || '';
  
  res.json({
    success: true,
    message: 'Форма успешно отправлена!',
    data: {
      testField,
      csrfTokenValid: true,
    },
  });
});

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
  
  // Если это CSRF-ошибка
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
    // Проверяем подключение к БД
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
      errorLogger.error('Database connection failed');
      console.error('');
      console.error('🛑 Сервер не может быть запущен без подключения к базе данных.');
      console.error('   Проверьте настройки PostgreSQL и файл .env');
      console.error('');
      process.exit(1);
    }
    
    // Запускаем сервер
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
      console.log('╚══════════════════════════════════════════════╝');
      console.log('');
    });
    
    // Обработка необработанных исключений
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
        // Закрываем пул сессий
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

// Запускаем сервер
startServer();