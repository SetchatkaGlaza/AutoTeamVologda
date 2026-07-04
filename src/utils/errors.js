// src/utils/errors.js

// Базовый класс ошибки приложения
class AppError extends Error {
  constructor(message, statusCode, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true; // Операционная ошибка (ожидаемая)
    
    Error.captureStackTrace(this, this.constructor);
  }
}

// Ошибка 404 - Страница не найдена
class NotFoundError extends AppError {
  constructor(message = 'Страница не найдена', details = null) {
    super(message, 404, details);
    this.name = 'NotFoundError';
  }
}

// Ошибка 400 - Неверные данные
class ValidationError extends AppError {
  constructor(message = 'Ошибка валидации данных', details = null) {
    super(message, 400, details);
    this.name = 'ValidationError';
  }
}

// Ошибка 401 - Не авторизован
class UnauthorizedError extends AppError {
  constructor(message = 'Требуется авторизация', details = null) {
    super(message, 401, details);
    this.name = 'UnauthorizedError';
  }
}

// Ошибка 403 - Доступ запрещен
class ForbiddenError extends AppError {
  constructor(message = 'Доступ запрещен', details = null) {
    super(message, 403, details);
    this.name = 'ForbiddenError';
  }
}

// Ошибка 500 - Внутренняя ошибка сервера
class InternalError extends AppError {
  constructor(message = 'Внутренняя ошибка сервера', details = null) {
    super(message, 500, details);
    this.isOperational = false; // Неоперационная ошибка (неожиданная)
    this.name = 'InternalError';
  }
}

module.exports = {
  AppError,
  NotFoundError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  InternalError,
};