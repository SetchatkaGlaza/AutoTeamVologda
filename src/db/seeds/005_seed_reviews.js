// src/db/seeds/005_seed_reviews.js
exports.seed = async function(knex) {
  // Очищаем существующие записи
  await knex('reviews').del();
  
  // Вставляем тестовые отзывы с разными рейтингами и статусами
  await knex('reviews').insert([
    // ============================================
    // ОПУБЛИКОВАННЫЕ ОТЗЫВЫ (is_published = true)
    // ============================================
    {
      id: 1,
      customer_name: 'Алексей Петров',
      email: 'alexey.petrov@mail.ru',
      rating: 5,
      text: 'Отличный сервис! Делал полную покраску BMW X5 после ДТП. Результат превзошел все ожидания — цвет подобрали идеально, работа выполнена на высшем уровне. Особенно порадовала честность: изначально озвучили одну цену, она же и осталась в итоге. Рекомендую всем!',
      service_type: 'Покраска',
      is_published: true,
      moderation_status: 'approved',
      is_verified: true,
      helpful_count: 12,
      created_at: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 дней назад
      updated_at: new Date(Date.now() - 28 * 24 * 60 * 60 * 1000),
    },
    {
      id: 2,
      customer_name: 'Дмитрий Козлов',
      email: 'dmitry.kozlov@gmail.com',
      rating: 5,
      text: 'Переваривали пороги на Toyota Camry 2010 года. Работа сложная, но ребята справились на отлично. Металл качественный, швы аккуратные, после покраски вообще не отличить от заводского. Цена адекватная, сроки соблюдены. Спасибо!',
      service_type: 'Сварочные работы',
      is_published: true,
      moderation_status: 'approved',
      is_verified: true,
      helpful_count: 8,
      created_at: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 23 * 24 * 60 * 60 * 1000),
    },
    {
      id: 3,
      customer_name: 'Сергей Иванов',
      rating: 4,
      text: 'Делал полировку кузова и фар перед продажей Mercedes. В целом доволен результатом, машина выглядит намного лучше. Единственный минус — немного задержали по срокам (обещали за 1 день, сделали за 2). Но качество работы на высоте, царапины убрали полностью.',
      service_type: 'Полировка',
      is_published: true,
      moderation_status: 'approved',
      is_verified: true,
      helpful_count: 5,
      created_at: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000),
    },
    {
      id: 4,
      customer_name: 'Андрей Смирнов',
      email: 'andrey.smirnov@yandex.ru',
      rating: 5,
      text: 'Восстанавливали бампер на Audi A4 после столкновения. Трещина была серьезная, думал, придется менять целиком. Но ребята предложили ремонт — вышло в 3 раза дешевле! Результат отличный, бампер как новый. Очень доволен, спасибо!',
      service_type: 'Ремонт бамперов',
      is_published: true,
      moderation_status: 'approved',
      is_verified: true,
      helpful_count: 15,
      created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 13 * 24 * 60 * 60 * 1000),
    },
    {
      id: 5,
      customer_name: 'Мария Новикова',
      rating: 5,
      text: 'Обращалась для полировки фар на Kia Rio. Одна фара была совсем мутная, думала, придется покупать новую. Но после полировки разница колоссальная — свет стал ярким, фара как новая. Цена более чем доступная, работа выполнена быстро. Рекомендую!',
      service_type: 'Полировка',
      is_published: true,
      moderation_status: 'approved',
      is_verified: true,
      helpful_count: 7,
      created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    },
    {
      id: 6,
      customer_name: 'Николай Федоров',
      email: 'nikolay.fedorov@mail.ru',
      rating: 4,
      text: 'Делал локальную покраску крыла на Mazda 6 после скола. Цвет подобрали идеально, переход незаметен. Работа выполнена качественно и в срок. Немного смутило, что не было возможности оплатить картой, но в остальном всё отлично.',
      service_type: 'Покраска',
      is_published: true,
      moderation_status: 'approved',
      is_verified: true,
      helpful_count: 3,
      created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    },
    {
      id: 7,
      customer_name: 'Ольга Кузнецова',
      rating: 5,
      text: 'Огромное спасибо мастерам за восстановление днища на Lada Vesta! Коррозия была серьезная, в других сервисах предлагали только замену, что стоило бы в 2 раза дороже. Здесь же качественно заварили, обработали антикором. Машина как новая снизу!',
      service_type: 'Сварочные работы',
      is_published: true,
      moderation_status: 'approved',
      is_verified: true,
      helpful_count: 9,
      created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    },
    {
      id: 8,
      customer_name: 'Павел Морозов',
      rating: 5,
      text: 'Делал защитную полировку с керамикой на Skoda Octavia. Эффект потрясающий — вода скатывается каплями, грязь не пристает, мыть машину стало намного легче. Прошло уже 3 месяца, покрытие держится отлично. Цена полностью оправдана качеством!',
      service_type: 'Полировка',
      is_published: true,
      moderation_status: 'approved',
      is_verified: true,
      helpful_count: 11,
      created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    },

    // ============================================
    // ОТЗЫВЫ НА МОДЕРАЦИИ (is_published = false)
    // ============================================
    {
      id: 9,
      customer_name: 'Игорь Волков',
      email: 'igor.volkov@gmail.com',
      rating: 4,
      text: 'Хороший сервис, делали покраску Volkswagen Polo. Качество отличное, цена приемлемая. Единственное — пришлось ждать неделю, хотя обещали за 3 дня. Но результат того стоил.',
      service_type: 'Покраска',
      is_published: false,
      moderation_status: 'pending',
      is_verified: false,
      helpful_count: 0,
      created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // Вчера
      updated_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    },
    {
      id: 10,
      customer_name: 'Елена Соколова',
      rating: 3,
      text: 'Обращалась для ремонта бампера. Работа выполнена, но остались мелкие недочеты — есть небольшие неровности. В целом нормально, но ожидала лучшего качества за такую цену.',
      service_type: 'Ремонт бамперов',
      is_published: false,
      moderation_status: 'pending',
      is_verified: false,
      helpful_count: 0,
      created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },

    // ============================================
    // ОТКЛОНЕННЫЙ ОТЗЫВ (спам/некорректный)
    // ============================================
    {
      id: 11,
      customer_name: 'Спам Бот',
      email: 'spam@spam.com',
      rating: 1,
      text: 'КУПИТЕ ДЕШЕВЫЕ ЧАСЫ НА САЙТЕ example.com! ЛУЧШИЕ ЦЕНЫ! АКЦИЯ!',
      service_type: null,
      is_published: false,
      moderation_status: 'rejected',
      is_verified: false,
      helpful_count: 0,
      admin_response: 'Отзыв отклонен: спам',
      moderated_at: new Date(Date.now() - 12 * 60 * 60 * 1000), // 12 часов назад
      created_at: new Date(Date.now() - 24 * 60 * 60 * 1000),
      updated_at: new Date(Date.now() - 12 * 60 * 60 * 1000),
    },
  ]);
  
  console.log('✅ Seed: 11 отзывов созданы');
  console.log('   • 8 опубликованных (approved)');
  console.log('   • 2 на модерации (pending)');
  console.log('   • 1 отклоненный (rejected)');
  console.log('   Средняя оценка опубликованных: 4.6 ★');
};