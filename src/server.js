// src/server.js
const config = require('./config/env');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const testConnection = require('./db/test-connection');

const app = require('./app');

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Парсеры body и cookies (перенесены из app.js, чтобы не дублировать)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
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

// Базовый маршрут
app.get('/', (req, res) => {
  res.render('pages/home/index', {
    title: 'Главная | AutoTeamVologda',
  });
});

// Функция запуска сервера
async function startServer() {
  try {
    // Проверяем подключение к БД
    const dbConnected = await testConnection();
    
    if (!dbConnected) {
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
      console.log('╚══════════════════════════════════════════════╝');
      console.log('');
    });
    
    // Обработка необработанных исключений
    process.on('unhandledRejection', (err) => {
      console.error('❌ Unhandled Rejection:', err);
      server.close(() => process.exit(1));
    });
    
    process.on('SIGTERM', () => {
      console.log('🛑 SIGTERM received. Shutting down gracefully...');
      server.close(() => process.exit(0));
    });
    
  } catch (error) {
    console.error('❌ Критическая ошибка при запуске сервера:', error);
    process.exit(1);
  }
}

// Запускаем сервер
startServer();