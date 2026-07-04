// src/config/env.js
const dotenv = require('dotenv');
const Joi = require('joi');
const path = require('path');

// Загружаем .env из корня проекта
const envPath = path.resolve(__dirname, '../../.env');
const result = dotenv.config({ path: envPath });

if (result.error) {
  console.error('❌ Ошибка загрузки .env файла:', result.error.message);
  process.exit(1);
}

// Схема валидации всех переменных окружения
const envSchema = Joi.object({
  // Server
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(3000),
  APP_URL: Joi.string().uri().required(),

  // Database
  DB_HOST: Joi.string().hostname().default('localhost'),
  DB_PORT: Joi.number().default(5432),
  DB_NAME: Joi.string().required(),
  DB_USER: Joi.string().required(),
  DB_PASSWORD: Joi.string().required(),
  DB_POOL_MIN: Joi.number().default(2),
  DB_POOL_MAX: Joi.number().default(10),

  // Session
  SESSION_SECRET: Joi.string().min(32).required(),
  SESSION_NAME: Joi.string().default('atv.sid'),
  SESSION_MAX_AGE: Joi.number().default(604800000), // 7 дней

  // CSRF
  CSRF_SECRET: Joi.string().min(16).required(),

  // Email
  SMTP_HOST: Joi.string().allow('').default(''),
  SMTP_PORT: Joi.number().allow('').default(465),
  SMTP_SECURE: Joi.boolean().default(true),
  SMTP_USER: Joi.string().allow('').default(''),
  SMTP_PASS: Joi.string().allow('').default(''),

  // Telegram
  TELEGRAM_BOT_TOKEN: Joi.string().allow('').default(''),
  TELEGRAM_CHAT_ID: Joi.string().allow('').default(''),

  // Security
  BCRYPT_SALT_ROUNDS: Joi.number().default(12),
  RATE_LIMIT_WINDOW_MS: Joi.number().default(900000),
  RATE_LIMIT_MAX_REQUESTS: Joi.number().default(100),

  // Uploads
  UPLOAD_MAX_SIZE: Joi.number().default(15728640),
  UPLOAD_DIR: Joi.string().default('./public/uploads'),
}).unknown(true);

// Валидируем переменные
const { value: envVars, error } = envSchema.validate(process.env, {
  abortEarly: false, // показать все ошибки сразу
  stripUnknown: true,
});

if (error) {
  console.error('❌ Ошибки валидации переменных окружения:');
  error.details.forEach((detail) => {
    console.error(`   • ${detail.message}`);
  });
  process.exit(1);
}

// Экспортируем конфигурацию по разделам
const config = {
  env: envVars.NODE_ENV,
  isDev: envVars.NODE_ENV === 'development',
  isProd: envVars.NODE_ENV === 'production',
  port: envVars.PORT,
  appUrl: envVars.APP_URL,

  db: {
    host: envVars.DB_HOST,
    port: envVars.DB_PORT,
    name: envVars.DB_NAME,
    user: envVars.DB_USER,
    password: envVars.DB_PASSWORD,
    pool: {
      min: envVars.DB_POOL_MIN,
      max: envVars.DB_POOL_MAX,
    },
  },

  session: {
    secret: envVars.SESSION_SECRET,
    name: envVars.SESSION_NAME,
    maxAge: envVars.SESSION_MAX_AGE,
  },

  csrf: {
    secret: envVars.CSRF_SECRET,
  },

  email: {
    host: envVars.SMTP_HOST,
    port: envVars.SMTP_PORT,
    secure: envVars.SMTP_SECURE,
    user: envVars.SMTP_USER,
    pass: envVars.SMTP_PASS,
    enabled: Boolean(envVars.SMTP_USER && envVars.SMTP_PASS),
  },

  telegram: {
    token: envVars.TELEGRAM_BOT_TOKEN,
    chatId: envVars.TELEGRAM_CHAT_ID,
    enabled: Boolean(envVars.TELEGRAM_BOT_TOKEN && envVars.TELEGRAM_CHAT_ID),
  },

  security: {
    bcryptSaltRounds: envVars.BCRYPT_SALT_ROUNDS,
    rateLimitWindowMs: envVars.RATE_LIMIT_WINDOW_MS,
    rateLimitMaxRequests: envVars.RATE_LIMIT_MAX_REQUESTS,
  },

  uploads: {
    maxSize: envVars.UPLOAD_MAX_SIZE,
    dir: path.resolve(__dirname, '../../', envVars.UPLOAD_DIR),
  },
};

module.exports = config;