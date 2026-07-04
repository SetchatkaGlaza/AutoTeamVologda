// src/db/test-connection.js
const db = require('./knex');
const config = require('../config/env');

async function testConnection() {
  console.log('');
  console.log('🔍 Тестирование подключения к PostgreSQL...');
  console.log(`   Host: ${config.db.host}:${config.db.port}`);
  console.log(`   Database: ${config.db.name}`);
  console.log(`   User: ${config.db.user}`);
  console.log('');

  try {
    // Проверяем соединение
    const result = await db.raw('SELECT version() as version, current_database() as db_name');
    
    console.log('✅ Подключение к PostgreSQL успешно!');
    console.log(`   Версия: ${result.rows[0].version}`);
    console.log(`   База данных: ${result.rows[0].db_name}`);
    console.log('');
    
    // Проверяем пул соединений
    const poolInfo = db.client.pool;
    console.log('📊 Информация о пуле соединений:');
    console.log(`   Минимум соединений: ${poolInfo.min}`);
    console.log(`   Максимум соединений: ${poolInfo.max}`);
    console.log(`   Текущие соединения: ${poolInfo.numUsed() + poolInfo.numFree()}`);
    console.log(`   Свободные соединения: ${poolInfo.numFree()}`);
    console.log(`   Используемые соединения: ${poolInfo.numUsed()}`);
    console.log('');
    
    return true;
  } catch (error) {
    console.error('❌ Ошибка подключения к PostgreSQL!');
    console.error('');
    
    if (error.code === 'ECONNREFUSED') {
      console.error('   Причина: Сервер PostgreSQL не запущен или недоступен.');
      console.error('   Решение: Запустите PostgreSQL и проверьте настройки в .env');
    } else if (error.code === '3D000') {
      console.error('   Причина: База данных не существует.');
      console.error('   Решение: Создайте базу данных командой:');
      console.error(`   psql -U postgres -c "CREATE DATABASE ${config.db.name};"`);
    } else if (error.code === '28P01') {
      console.error('   Причина: Неверный пароль или пользователь.');
      console.error('   Решение: Проверьте DB_USER и DB_PASSWORD в .env');
    } else {
      console.error('   Детали ошибки:');
      console.error(`   ${error.message}`);
    }
    
    console.error('');
    return false;
  }
}

// Запуск теста, если скрипт вызван напрямую
if (require.main === module) {
  testConnection()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('Неожиданная ошибка:', error);
      process.exit(1);
    });
}

module.exports = testConnection;