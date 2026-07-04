// src/db/seeds/001_seed_admin.js
const bcrypt = require('bcrypt');
const config = require('../../config/env');

exports.seed = async function(knex) {
  // Очищаем существующие записи
  await knex('users').del();
  
  // Генерируем bcrypt-хеш для пароля
  const saltRounds = config.security.bcryptSaltRounds;
  const plainPassword = 'admin123';
  const passwordHash = await bcrypt.hash(plainPassword, saltRounds);
  
  // Вставляем первого администратора
  await knex('users').insert([
    {
      id: 1,
      email: 'admin@autoteamvologda.ru',
      password_hash: passwordHash,
      name: 'Главный администратор',
      role: 'admin',
      is_active: true,
      login_attempts: 0,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);
  
  console.log('✅ Seed: первый администратор создан');
  console.log('   Email: admin@autoteamvologda.ru');
  console.log('   Password: admin123');
  console.log('   ⚠️  ВАЖНО: Смените пароль после первого входа!');
};