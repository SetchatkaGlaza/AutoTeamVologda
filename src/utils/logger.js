// src/utils/logger.js
const winston = require('winston');
const path = require('path');
const DailyRotateFile = require('winston-daily-rotate-file');
const config = require('../config/env');

// Форматирование логов
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Формат для консоли (более читаемый)
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      msg += ` ${JSON.stringify(meta)}`;
    }
    return msg;
  })
);

// Транспорты для общего логгера
const transports = [
  // Консоль (всегда)
  new winston.transports.Console({
    format: consoleFormat,
    level: config.isDev ? 'debug' : 'info',
  }),
];

// В продакшене добавляем файловые транспорты
if (config.isProd) {
  // Общий лог (все уровни)
  transports.push(
    new DailyRotateFile({
      filename: path.join(__dirname, '../../logs/combined-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d', // Хранить 14 дней
      format: logFormat,
      level: 'info',
    })
  );

  // Лог ошибок (только error и выше)
  transports.push(
    new DailyRotateFile({
      filename: path.join(__dirname, '../../logs/error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d', // Хранить 30 дней
      format: logFormat,
      level: 'error',
    })
  );

  // Лог безопасности (security events)
  transports.push(
    new DailyRotateFile({
      filename: path.join(__dirname, '../../logs/security-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '90d', // Хранить 90 дней
      format: logFormat,
      level: 'warn',
    })
  );
}

// Основной логгер
const logger = winston.createLogger({
  level: config.isDev ? 'debug' : 'info',
  format: logFormat,
  transports,
  exitOnError: false,
});

// Логгер для безопасности (отдельный экземпляр)
const securityLogger = winston.createLogger({
  level: 'warn',
  format: logFormat,
  transports: [
    new winston.transports.Console({
      format: consoleFormat,
    }),
    new DailyRotateFile({
      filename: path.join(__dirname, '../../logs/security-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '90d',
      format: logFormat,
    }),
  ],
  exitOnError: false,
});

// Логгер для ошибок (отдельный экземпляр)
const errorLogger = winston.createLogger({
  level: 'error',
  format: logFormat,
  transports: [
    new winston.transports.Console({
      format: consoleFormat,
    }),
    new DailyRotateFile({
      filename: path.join(__dirname, '../../logs/error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d',
      format: logFormat,
    }),
  ],
  exitOnError: false,
});

module.exports = {
  logger,
  securityLogger,
  errorLogger,
};