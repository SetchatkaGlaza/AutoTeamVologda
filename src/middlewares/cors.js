// src/middlewares/cors.js
const cors = require('cors');
const config = require('../config/env');

// Настройка CORS
const corsOptions = {
  origin: (origin, callback) => {
    // Разрешаем запросы без origin (например, Postman, мобильные приложения)
    if (!origin) return callback(null, true);
    
    // В режиме разработки разрешаем все источники
    if (config.isDev) {
      return callback(null, true);
    }
    
    // В продакшене разрешаем только свой домен
    const allowedOrigins = [
      config.appUrl,
      'https://autoteamvologda.ru',
      'https://www.autoteamvologda.ru',
    ];
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  exposedHeaders: ['X-Total-Count'],
  credentials: true, // Разрешаем отправку cookies
  maxAge: 86400, // 24 часа (кэширование preflight запросов)
};

const corsMiddleware = cors(corsOptions);

module.exports = corsMiddleware;