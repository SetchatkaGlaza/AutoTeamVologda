// src/db/migrations/013_add_performance_indexes.js
exports.up = function(knex) {
  return knex.raw(`
    -- ============================================
    -- СОСТАВНЫЕ ИНДЕКСЫ ДЛЯ ЧАСТЫХ ЗАПРОСОВ
    -- ============================================
    
    -- Bookings: фильтрация по статусу + сортировка по дате (для CRM)
    CREATE INDEX IF NOT EXISTS idx_bookings_status_created_desc 
    ON bookings (status, created_at DESC);
    
    -- Bookings: поиск по телефону + статус (для быстрого поиска клиента)
    CREATE INDEX IF NOT EXISTS idx_bookings_phone_status 
    ON bookings (phone, status);
    
    -- Bookings: заявки за период (для аналитики)
    CREATE INDEX IF NOT EXISTS idx_bookings_created_status 
    ON bookings (created_at DESC, status);
    
    -- Reviews: опубликованные + рейтинг (для страницы отзывов)
    CREATE INDEX IF NOT EXISTS idx_reviews_published_rating 
    ON reviews (is_published, rating DESC, created_at DESC);
    
    -- Reviews: на модерации + дата (для админки)
    CREATE INDEX IF NOT EXISTS idx_reviews_moderation_created 
    ON reviews (moderation_status, created_at DESC);
    
    -- Services: активные + сортировка (для главной страницы)
    CREATE INDEX IF NOT EXISTS idx_services_active_sort 
    ON services (is_active, sort_order ASC, created_at DESC);
    
    -- Gallery: опубликованные + избранные + дата (для главной)
    CREATE INDEX IF NOT EXISTS idx_gallery_published_featured 
    ON gallery (is_published, is_featured DESC, created_at DESC);
    
    -- Gallery: по категории + дата (для фильтрации)
    CREATE INDEX IF NOT EXISTS idx_gallery_category_published 
    ON gallery (category_id, is_published, created_at DESC);
    
    -- Gallery: по услуге + дата (для связанных работ)
    CREATE INDEX IF NOT EXISTS idx_gallery_service_published 
    ON gallery (service_id, is_published, created_at DESC);
    
    -- Admin logs: пользователь + дата (для аудита)
    CREATE INDEX IF NOT EXISTS idx_admin_logs_user_date 
    ON admin_logs (user_id, created_at DESC);
    
    -- Admin logs: тип действия + дата (для фильтрации)
    CREATE INDEX IF NOT EXISTS idx_admin_logs_action_date 
    ON admin_logs (action, created_at DESC);
    
    -- Admin logs: тип объекта + дата (для поиска по сущностям)
    CREATE INDEX IF NOT EXISTS idx_admin_logs_target_date 
    ON admin_logs (target_type, target_id, created_at DESC);
    
    -- Service prices: услуга + активные + сортировка
    CREATE INDEX IF NOT EXISTS idx_service_prices_service_active 
    ON service_prices (service_id, is_active, sort_order ASC);
    
    -- ============================================
    -- ЧАСТИЧНЫЕ ИНДЕКСЫ (для часто используемых фильтров)
    -- ============================================
    
    -- Только новые заявки (самый частый запрос в CRM)
    CREATE INDEX IF NOT EXISTS idx_bookings_new_only 
    ON bookings (created_at DESC) 
    WHERE status = 'new';
    
    -- Только опубликованные отзывы
    CREATE INDEX IF NOT EXISTS idx_reviews_published_only 
    ON reviews (created_at DESC) 
    WHERE is_published = true;
    
    -- Только избранные работы
    CREATE INDEX IF NOT EXISTS idx_gallery_featured_only 
    ON gallery (created_at DESC) 
    WHERE is_featured = true AND is_published = true;
    
    -- ============================================
    -- ИНДЕКСЫ ДЛЯ АГРЕГАЦИИ И СТАТИСТИКИ
    -- ============================================
    
    -- Статистика по статусам заявок
    CREATE INDEX IF NOT EXISTS idx_bookings_status_count 
    ON bookings (status) 
    WHERE status IN ('new', 'contacted', 'confirmed');
    
    -- Статистика по рейтингам отзывов
    CREATE INDEX IF NOT EXISTS idx_reviews_rating_count 
    ON reviews (rating) 
    WHERE is_published = true;
  `);
};

exports.down = function(knex) {
  return knex.raw(`
    DROP INDEX IF EXISTS idx_bookings_status_created_desc;
    DROP INDEX IF EXISTS idx_bookings_phone_status;
    DROP INDEX IF EXISTS idx_bookings_created_status;
    DROP INDEX IF EXISTS idx_reviews_published_rating;
    DROP INDEX IF EXISTS idx_reviews_moderation_created;
    DROP INDEX IF EXISTS idx_services_active_sort;
    DROP INDEX IF EXISTS idx_gallery_published_featured;
    DROP INDEX IF EXISTS idx_gallery_category_published;
    DROP INDEX IF EXISTS idx_gallery_service_published;
    DROP INDEX IF EXISTS idx_admin_logs_user_date;
    DROP INDEX IF EXISTS idx_admin_logs_action_date;
    DROP INDEX IF EXISTS idx_admin_logs_target_date;
    DROP INDEX IF EXISTS idx_service_prices_service_active;
    DROP INDEX IF EXISTS idx_bookings_new_only;
    DROP INDEX IF EXISTS idx_reviews_published_only;
    DROP INDEX IF EXISTS idx_gallery_featured_only;
    DROP INDEX IF EXISTS idx_bookings_status_count;
    DROP INDEX IF EXISTS idx_reviews_rating_count;
  `);
};