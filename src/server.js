const config = require('./config/env');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const app = require('./app');

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Базовые middleware (детально настроим на следующих подэтапах)
app.use(helmet({ contentSecurityPolicy: false }));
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

// Запуск сервера
const server = app.listen(config.port, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║   🚀 AutoTeamVologda (ATV) Server Started   ║');
  console.log('╠══════════════════════════════════════════════╣');
  console.log(`║  🌐 URL:      ${config.appUrl.padEnd(30)}║`);
  console.log(`║  🔌 Port:     ${String(config.port).padEnd(30)}║`);
  console.log(`║  📦 Env:      ${config.env.padEnd(30)}║`);
  console.log(`║  📧 Email:    ${(config.email.enabled ? '✅ enabled' : '⚠️  disabled').padEnd(30)}║`);
  console.log(`║  💬 Telegram: ${(config.telegram.enabled ? '✅ enabled' : '⚠️  disabled').padEnd(30)}║`);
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