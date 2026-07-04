// src/middlewares/security.js
const helmet = require('helmet');
const config = require('../config/env');

// Настройка Helmet для защиты HTTP-заголовков
const securityMiddleware = helmet({
  // Content Security Policy (CSP)
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "'unsafe-inline'", // Для inline-скриптов в EJS
        "https://api-maps.yandex.ru", // Яндекс.Карты
        "https://mc.yandex.ru", // Яндекс.Метрика
      ],
      styleSrc: [
        "'self'",
        "'unsafe-inline'", // Для inline-стилей
        "https://fonts.googleapis.com", // Google Fonts
      ],
      imgSrc: [
        "'self'",
        "data:", // Для base64 изображений
        "https:", // Для внешних изображений
      ],
      fontSrc: [
        "'self'",
        "https://fonts.gstatic.com", // Google Fonts
      ],
      connectSrc: [
        "'self'",
        "https://api-maps.yandex.ru", // Яндекс.Карты
        "https://mc.yandex.ru", // Яндекс.Метрика
      ],
      frameSrc: [
        "'self'",
        "https://yandex.ru", // Для карт в iframe
      ],
      objectSrc: ["'none'"], // Запрет Flash и других плагинов
      baseUri: ["'self'"],
      formAction: ["'self'"],
    },
  },
  
  // Cross-Origin Embedder Policy
  crossOriginEmbedderPolicy: false, // Отключаем для совместимости с картами
  
  // Cross-Origin Opener Policy
  crossOriginOpenerPolicy: {
    policy: "same-origin",
  },
  
  // Cross-Origin Resource Policy
  crossOriginResourcePolicy: {
    policy: "same-origin",
  },
  
  // DNS Prefetch Control
  dnsPrefetchControl: {
    allow: false,
  },
  
  // Frameguard (защита от clickjacking)
  frameguard: {
    action: "deny", // Запрет встраивания сайта в iframe
  },
  
  // Hide X-Powered-By заголовок
  hidePoweredBy: true,
  
  // HTTP Strict Transport Security (HSTS)
  hsts: {
    maxAge: 31536000, // 1 год
    includeSubDomains: true,
    preload: true,
  },
  
  // IE No Open
  ieNoOpen: true,
  
  // No Sniff (запрет MIME-sniffing)
  noSniff: true,
  
  // Referrer Policy
  referrerPolicy: {
    policy: "strict-origin-when-cross-origin",
  },
  
  // X-XSS-Protection
  xssFilter: true,
  
  // Permissions Policy (контроль доступа к API браузера)
  permissionsPolicy: {
    features: {
      camera: [],
      microphone: [],
      geolocation: ["self"], // Разрешаем только для своего домена
      payment: [],
    },
  },
});

module.exports = securityMiddleware;