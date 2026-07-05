// src/db/seeds/004_seed_bookings.js
exports.seed = async function(knex) {
  // Очищаем существующие записи
  await knex('bookings').del();
  
  // Вставляем тестовые заявки с разными статусами
  await knex('bookings').insert([
    {
      id: 1,
      customer_name: 'Алексей Петров',
      phone: '+7 (921) 123-45-67',
      email: 'alexey.petrov@mail.ru',
      service_id: 1, // Покраска
      car_model: 'BMW X5',
      desired_date: '2026-07-10',
      desired_time_slot: 'Утро',
      comment: 'Есть глубокая царапина на капоте, нужно подобрать цвет. Машина 2022 года.',
      status: 'new',
      source: 'website',
      ip_address: '192.168.1.100',
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      created_at: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 час назад
      updated_at: new Date(Date.now() - 1 * 60 * 60 * 1000),
    },
    {
      id: 2,
      customer_name: 'Дмитрий Козлов',
      phone: '+7 (911) 234-56-78',
      service_id: 2, // Сварка
      car_model: 'Toyota Camry',
      desired_date: '2026-07-08',
      desired_time_slot: 'День',
      comment: 'Гнилые пороги, нужна переварка. Машина 2010 года.',
      status: 'contacted',
      source: 'website',
      ip_address: '192.168.1.101',
      user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0)',
      admin_comment: 'Позвонил, договорились на осмотр в четверг',
      created_at: new Date(Date.now() - 3 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      id: 3,
      customer_name: 'Сергей Иванов',
      phone: '+7 (921) 345-67-89',
      email: 'sergey.ivanov@gmail.com',
      service_id: 3, // Полировка
      car_model: 'Mercedes E-Class',
      desired_date: '2026-07-07',
      desired_time_slot: 'Вечер',
      comment: 'Полировка фар и кузова перед продажей.',
      status: 'confirmed',
      source: 'website',
      ip_address: '192.168.1.102',
      user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      admin_comment: 'Подтверждена запись на 15:00',
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 12 * 60 * 60 * 1000),
    },
    {
      id: 4,
      customer_name: 'Андрей Смирнов',
      phone: '+7 (911) 456-78-90',
      service_id: 4, // Ремонт бамперов
      car_model: 'Audi A4',
      desired_date: '2026-07-05',
      desired_time_slot: 'Любое время',
      comment: 'Трещина на бампере после ДТП.',
      status: 'completed',
      source: 'website',
      ip_address: '192.168.1.103',
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      admin_comment: 'Работа выполнена, клиент доволен',
      created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
    {
      id: 5,
      customer_name: 'Игорь Волков',
      phone: '+7 (921) 567-89-01',
      email: 'igor.volkov@yandex.ru',
      service_id: 1, // Покраска
      car_model: 'Volkswagen Polo',
      desired_date: null,
      desired_time_slot: null,
      comment: 'Хочу перекрасить весь кузов в черный цвет. Нужна консультация.',
      status: 'new',
      source: 'website',
      ip_address: '192.168.1.104',
      user_agent: 'Mozilla/5.0 (Linux; Android 13)',
      created_at: new Date(Date.now() - 30 * 60 * 1000), // 30 минут назад
      updated_at: new Date(Date.now() - 30 * 60 * 1000),
    },
    {
      id: 6,
      customer_name: 'Мария Новикова',
      phone: '+7 (911) 678-90-12',
      service_id: 3, // Полировка
      car_model: 'Kia Rio',
      desired_date: '2026-07-12',
      desired_time_slot: 'Утро',
      comment: 'Мелкие царапины по всему кузову.',
      status: 'new',
      source: 'vk',
      ip_address: '192.168.1.105',
      user_agent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)',
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 2 * 60 * 60 * 1000),
    },
    {
      id: 7,
      customer_name: 'Павел Морозов',
      phone: '+7 (921) 789-01-23',
      email: 'pavel.morozov@mail.ru',
      service_id: 2, // Сварка
      car_model: 'Lada Vesta',
      desired_date: '2026-07-15',
      desired_time_slot: 'День',
      comment: 'Ремонт днища, есть сквозная коррозия.',
      status: 'contacted',
      source: 'phone',
      ip_address: null,
      user_agent: null,
      admin_comment: 'Позвонил клиент, назначили осмотр на понедельник',
      created_at: new Date(Date.now() - 4 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 1 * 60 * 60 * 1000),
    },
    {
      id: 8,
      customer_name: 'Елена Соколова',
      phone: '+7 (911) 890-12-34',
      service_id: 4, // Ремонт бамперов
      car_model: 'Hyundai Solaris',
      desired_date: '2026-07-09',
      desired_time_slot: 'Вечер',
      comment: 'Оторвалось крепление бампера после столкновения.',
      status: 'cancelled',
      source: 'website',
      ip_address: '192.168.1.106',
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      admin_comment: 'Клиент передумал, нашел другой сервис',
      created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
    },
    {
      id: 9,
      customer_name: 'Николай Федоров',
      phone: '+7 (921) 901-23-45',
      email: 'nikolay.fedorov@gmail.com',
      service_id: 1, // Покраска
      car_model: 'Mazda 6',
      desired_date: '2026-07-11',
      desired_time_slot: 'День',
      comment: 'Локальная покраска крыла, есть скол.',
      status: 'confirmed',
      source: 'website',
      ip_address: '192.168.1.107',
      user_agent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 11_0)',
      admin_comment: 'Запись подтверждена на 14:00',
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    },
    {
      id: 10,
      customer_name: 'Ольга Кузнецова',
      phone: '+7 (911) 012-34-56',
      service_id: 3, // Полировка
      car_model: 'Skoda Octavia',
      desired_date: '2026-07-06',
      desired_time_slot: 'Утро',
      comment: 'Полировка фар, одна фара помутнела.',
      status: 'completed',
      source: 'website',
      ip_address: '192.168.1.108',
      user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      admin_comment: 'Работа выполнена за 2 часа, клиент доволен',
      created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
    },
  ]);
  
  console.log('✅ Seed: 10 тестовых заявок созданы');
  console.log('   • 3 новых (new)');
  console.log('   • 2 в работе (contacted)');
  console.log('   • 2 подтвержденных (confirmed)');
  console.log('   • 2 завершенных (completed)');
  console.log('   • 1 отмененная (cancelled)');
};