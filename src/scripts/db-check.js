// src/scripts/db-check.js
/**
 * Скрипт для проверки целостности базы данных
 * Использование: npm run db:check
 */

const knex = require('../db/knex');

async function checkDatabase() {
  console.log('');
  console.log('🔍 Проверка целостности базы данных...');
  console.log('');
  
  const checks = [];
  
  try {
    // ============================================
    // ПРОВЕРКА 1: Все таблицы существуют
    // ============================================
    const requiredTables = [
      'users', 'services', 'service_prices', 'bookings', 
      'reviews', 'gallery', 'gallery_categories', 'gallery_images',
      'settings', 'pages', 'admin_logs', 'session'
    ];
    
    console.log('📋 Проверка таблиц:');
    for (const table of requiredTables) {
      try {
        const exists = await knex.raw(`
          SELECT EXISTS (
            SELECT FROM pg_tables 
            WHERE schemaname = 'public' AND tablename = ?
          )
        `, [table]);
        
        if (exists.rows[0].exists) {
          console.log(`   ✅ ${table}`);
          checks.push({ name: `Table ${table}`, status: 'ok' });
        } else {
          console.log(`   ❌ ${table} — НЕ СУЩЕСТВУЕТ`);
          checks.push({ name: `Table ${table}`, status: 'missing' });
        }
      } catch (err) {
        console.log(`   ❌ ${table} — ОШИБКА: ${err.message}`);
        checks.push({ name: `Table ${table}`, status: 'error' });
      }
    }
    console.log('');
    
    // ============================================
    // ПРОВЕРКА 2: Критичные данные
    // ============================================
    console.log('📊 Проверка данных:');
    
    // Администратор
    const admin = await knex('users').where({ role: 'admin' }).first();
    if (admin) {
      console.log(`   ✅ Администратор: ${admin.email}`);
      checks.push({ name: 'Admin user', status: 'ok' });
    } else {
      console.log('   ❌ Администратор не найден');
      checks.push({ name: 'Admin user', status: 'missing' });
    }
    
    // Услуги
    const servicesCount = await knex('services').where({ is_active: true }).count('id as count').first();
    if (parseInt(servicesCount.count) >= 4) {
      console.log(`   ✅ Услуги: ${servicesCount.count} активных`);
      checks.push({ name: 'Services', status: 'ok' });
    } else {
      console.log(`   ⚠️  Услуги: ${servicesCount.count} (ожидается минимум 4)`);
      checks.push({ name: 'Services', status: 'warning' });
    }
    
    // Прайсы
    const pricesCount = await knex('service_prices').where({ is_active: true }).count('id as count').first();
    if (parseInt(pricesCount.count) >= 15) {
      console.log(`   ✅ Прайсы: ${pricesCount.count} позиций`);
      checks.push({ name: 'Prices', status: 'ok' });
    } else {
      console.log(`   ⚠️  Прайсы: ${pricesCount.count} (ожидается минимум 15)`);
      checks.push({ name: 'Prices', status: 'warning' });
    }
    
    // Настройки
    const settingsCount = await knex('settings').count('key as count').first();
    if (parseInt(settingsCount.count) >= 20) {
      console.log(`   ✅ Настройки: ${settingsCount.count} записей`);
      checks.push({ name: 'Settings', status: 'ok' });
    } else {
      console.log(`   ⚠️  Настройки: ${settingsCount.count} (ожидается минимум 20)`);
      checks.push({ name: 'Settings', status: 'warning' });
    }
    
    // Страницы
    const pagesCount = await knex('pages').where({ is_published: true }).count('id as count').first();
    if (parseInt(pagesCount.count) >= 3) {
      console.log(`   ✅ Страницы: ${pagesCount.count} опубликованных`);
      checks.push({ name: 'Pages', status: 'ok' });
    } else {
      console.log(`   ⚠️  Страницы: ${pagesCount.count} (ожидается минимум 3)`);
      checks.push({ name: 'Pages', status: 'warning' });
    }
    
    // Категории галереи
    const categoriesCount = await knex('gallery_categories').where({ is_active: true }).count('id as count').first();
    if (parseInt(categoriesCount.count) >= 4) {
      console.log(`   ✅ Категории галереи: ${categoriesCount.count}`);
      checks.push({ name: 'Gallery categories', status: 'ok' });
    } else {
      console.log(`   ⚠️  Категории галереи: ${categoriesCount.count} (ожидается 4)`);
      checks.push({ name: 'Gallery categories', status: 'warning' });
    }
    
    console.log('');
    
    // ============================================
    // ПРОВЕРКА 3: Индексы
    // ============================================
    console.log('📈 Проверка индексов:');
    
    const indexesResult = await knex.raw(`
      SELECT tablename, COUNT(*) as index_count
      FROM pg_indexes
      WHERE schemaname = 'public'
      GROUP BY tablename
      ORDER BY tablename
    `);
    
    const criticalTables = ['bookings', 'services', 'reviews', 'gallery'];
    for (const table of criticalTables) {
      const row = indexesResult.rows.find(r => r.tablename === table);
      if (row && parseInt(row.index_count) >= 3) {
        console.log(`   ✅ ${table}: ${row.index_count} индексов`);
        checks.push({ name: `Indexes ${table}`, status: 'ok' });
      } else {
        const count = row ? row.index_count : 0;
        console.log(`   ⚠️  ${table}: ${count} индексов (ожидается минимум 3)`);
        checks.push({ name: `Indexes ${table}`, status: 'warning' });
      }
    }
    
    console.log('');
    
    // ============================================
    // ПРОВЕРКА 4: Полнотекстовый поиск
    // ============================================
    console.log('🔎 Проверка полнотекстового поиска:');
    
    try {
      const ftsCheck = await knex.raw(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'search_vector'
      `);
      
      if (ftsCheck.rows.length > 0) {
        console.log('   ✅ Полнотекстовый поиск настроен');
        checks.push({ name: 'Full-text search', status: 'ok' });
      } else {
        console.log('   ⚠️  Полнотекстовый поиск не настроен');
        checks.push({ name: 'Full-text search', status: 'warning' });
      }
    } catch (err) {
      console.log(`   ❌ Ошибка проверки: ${err.message}`);
      checks.push({ name: 'Full-text search', status: 'error' });
    }
    
    console.log('');
    
    // ============================================
    // ИТОГ
    // ============================================
    const okCount = checks.filter(c => c.status === 'ok').length;
    const warnCount = checks.filter(c => c.status === 'warning').length;
    const errCount = checks.filter(c => c.status === 'error' || c.status === 'missing').length;
    
    console.log('═══════════════════════════════════════');
    console.log(`📊 ИТОГ: ${okCount} ✅ | ${warnCount} ⚠️  | ${errCount} ❌`);
    console.log('═══════════════════════════════════════');
    console.log('');
    
    if (errCount > 0) {
      console.log('❌ Обнаружены критические проблемы. Запустите: npm run db:reset');
      process.exit(1);
    } else if (warnCount > 0) {
      console.log('⚠️  Есть предупреждения. Рекомендуется запустить: npm run db:reset');
      process.exit(0);
    } else {
      console.log('✅ Все проверки пройдены успешно!');
      process.exit(0);
    }
    
  } catch (error) {
    console.error('❌ Ошибка при проверке БД:', error.message);
    process.exit(1);
  } finally {
    await knex.destroy();
  }
}

checkDatabase();