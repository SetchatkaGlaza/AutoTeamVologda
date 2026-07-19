// src/server.js
const config = require('./config/env');
const path = require('path');
const testConnection = require('./db/test-connection');
const { errorLogger } = require('./utils/logger');
const { sessionPool } = require('./middlewares/session');
const { 
  notFoundHandler, 
  errorHandler,
  handleUncaughtException,
  handleUnhandledRejection 
} = require('./middlewares/errorHandler');

const app = require('./app');

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, '../views'));

// ============================================
// ОБРАБОТЧИКИ ОШИБОК (в самом конце, после всех роутов из app.js)
// ============================================
app.use(notFoundHandler);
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