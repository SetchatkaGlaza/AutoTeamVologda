require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const app = require('./app');

const PORT = process.env.PORT || 3000;

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// Middleware
app.use(helmet({ contentSecurityPolicy: false })); // Временно отключаем CSP для разработки
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Статика (результаты сборки Vite и загрузки)
app.use(express.static(path.join(__dirname, '../public')));

// Глобальные переменные для EJS
app.use((req, res, next) => {
  res.locals.currentUrl = req.originalUrl;
  res.locals.isDev = process.env.NODE_ENV === 'development';
  next();
});

// Базовый маршрут для проверки
app.get('/', (req, res) => {
  res.render('pages/home/index', { title: 'Главная | AutoTeamVologda' });
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`🚀 Сервер ATV запущен на http://localhost:${PORT}`);
});