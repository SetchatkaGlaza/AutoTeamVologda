// src/scripts/db-reset.js
/**
 * Скрипт для полной перезагрузки базы данных
 * Использовать ТОЛЬКО в режиме разработки!
 * 
 * Использование: npm run db:reset
 */

const knex = require('../db/knex');
const { logger } = require('../utils/logger');

async function resetDatabase() {
  console.log('');
  console.log('⚠️  ВНИМАНИЕ: Полная перезагрузка базы данных!');
  console.log('   Все данные будут удалены и восстановлены из seed.');
  console.log('');
  
  // Проверка окружения
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ ОШИБКА: Нельзя запускать db:reset в production!');
    process.exit(1);
  }
  
  try {
    // Получаем список всех таблиц
    const tables = await knex.raw(`
      SELECT tablename FROM pg_tables 
      WHERE schemaname = 'public' 
      AND tablename NOT LIKE 'knex_%'
    `);
    
    const tableNames = tables.rows.map(row => row.tablename);
    
    console.log('📋 Найденные таблицы:');
    tableNames.forEach(t => console.log(`   • ${t}`));
    console.log('');
    
    // Отключаем foreign key checks
    await knex.raw('SET session_replication_role = replica;');
    
    // Очищаем все таблицы
    console.log('🗑️  Очистка таблиц...');
    for (const table of tableNames) {
      await knex(table).del();
      console.log(`   ✓ ${table}`);
    }
    
    // Включаем foreign key checks обратно
    await knex.raw('SET session_replication_role = DEFAULT;');
    
    console.log('');
    console.log('🌱 Запуск seed...');
    
    // Запускаем все seed в правильном порядке
    const seedFiles = [
      '001_seed_admin.js',
      '002_seed_services.js',
      '003_seed_service_prices.js',
      '004_seed_bookings.js',
      '005_seed_reviews.js',
      '006_seed_gallery.js',
      '007_seed_settings.js',
      '008_seed_pages.js',
      '009_seed_additional_pages.js',
      '010_seed_analytics_settings.js',
    ];
    
    for (const seedFile of seedFiles) {
      try {
        const seed = require(`../db/seeds/${seedFile}`);
        await seed.seed(knex);
        console.log(`   ✓ ${seedFile}`);
      } catch (err) {
        console.error(`   ✗ ${seedFile}: ${err.message}`);
      }
    }
    
    console.log('');
    console.log('✅ База данных успешно перезапущена!');
    console.log('');
    console.log('📊 Итоговая статистика:');
    
    // Выводим статистику
    const stats = await Promise.all([
      knex('users').count('id as count').first(),
      knex('services').count('id as count').first(),
      knex('service_prices').count('id as count').first(),
      knex('bookings').count('id as count').first(),
      knex('reviews').count('id as count').first(),
      knex('gallery').count('id as count').first(),
      knex('gallery_categories').count('id as count').first(),
      knex('settings').count('key as count').first(),
      knex('pages').count('id as count').first(),
    ]);
    
    console.log(`   👥 Пользователи: ${stats[0].count}`);
    console.log(`   🔧 Услуги: ${stats[1].count}`);
    console.log(`   💰 Прайсы: ${stats[2].count}`);
    console.log(`   📋 Заявки: ${stats[3].count}`);
    console.log(`   ⭐ Отзывы: ${stats[4].count}`);
    console.log(`   🖼️  Галерея: ${stats[5].count}`);
    console.log(`   📁 Категории: ${stats[6].count}`);
    console.log(`   ⚙️  Настройки: ${stats[7].count}`);
    console.log(`   📄 Страницы: ${stats[8].count}`);
    console.log('');
    
  } catch (error) {
    console.error('❌ Ошибка при перезагрузке БД:', error.message);
    logger.error('Database reset failed', { error: error.message, stack: error.stack });
    process.exit(1);
  } finally {
    await knex.destroy();
  }
}

resetDatabase();