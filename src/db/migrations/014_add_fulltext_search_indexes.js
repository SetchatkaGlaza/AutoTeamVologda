// src/db/migrations/014_add_fulltext_search_indexes.js
exports.up = function(knex) {
  return knex.raw(`
    -- ============================================
    -- ПОЛНОТЕКСТОВЫЙ ПОИСК (GIN индексы)
    -- ============================================
    
    -- Добавляем колонки для полнотекстового поиска
    ALTER TABLE services 
    ADD COLUMN IF NOT EXISTS search_vector tsvector;
    
    ALTER TABLE gallery 
    ADD COLUMN IF NOT EXISTS search_vector tsvector;
    
    ALTER TABLE reviews 
    ADD COLUMN IF NOT EXISTS search_vector tsvector;
    
    -- Создаем функции для обновления search_vector
    CREATE OR REPLACE FUNCTION services_search_vector_update() RETURNS trigger AS $$
    BEGIN
      NEW.search_vector := 
        setweight(to_tsvector('russian', COALESCE(NEW.title, '')), 'A') ||
        setweight(to_tsvector('russian', COALESCE(NEW.short_description, '')), 'B') ||
        setweight(to_tsvector('russian', COALESCE(NEW.full_description, '')), 'C');
      RETURN NEW;
    END
    $$ LANGUAGE plpgsql;
    
    CREATE OR REPLACE FUNCTION gallery_search_vector_update() RETURNS trigger AS $$
    BEGIN
      NEW.search_vector := 
        setweight(to_tsvector('russian', COALESCE(NEW.title, '')), 'A') ||
        setweight(to_tsvector('russian', COALESCE(NEW.description, '')), 'B') ||
        setweight(to_tsvector('russian', COALESCE(NEW.car_brand, '')), 'A') ||
        setweight(to_tsvector('russian', COALESCE(NEW.car_model, '')), 'A');
      RETURN NEW;
    END
    $$ LANGUAGE plpgsql;
    
    CREATE OR REPLACE FUNCTION reviews_search_vector_update() RETURNS trigger AS $$
    BEGIN
      NEW.search_vector := 
        setweight(to_tsvector('russian', COALESCE(NEW.customer_name, '')), 'A') ||
        setweight(to_tsvector('russian', COALESCE(NEW.text, '')), 'B');
      RETURN NEW;
    END
    $$ LANGUAGE plpgsql;
    
    -- Создаем триггеры для автоматического обновления
    DROP TRIGGER IF EXISTS services_search_vector_trigger ON services;
    CREATE TRIGGER services_search_vector_trigger
      BEFORE INSERT OR UPDATE ON services
      FOR EACH ROW EXECUTE FUNCTION services_search_vector_update();
    
    DROP TRIGGER IF EXISTS gallery_search_vector_trigger ON gallery;
    CREATE TRIGGER gallery_search_vector_trigger
      BEFORE INSERT OR UPDATE ON gallery
      FOR EACH ROW EXECUTE FUNCTION gallery_search_vector_update();
    
    DROP TRIGGER IF EXISTS reviews_search_vector_trigger ON reviews;
    CREATE TRIGGER reviews_search_vector_trigger
      BEFORE INSERT OR UPDATE ON reviews
      FOR EACH ROW EXECUTE FUNCTION reviews_search_vector_update();
    
    -- Обновляем search_vector для существующих записей
    UPDATE services SET search_vector = 
      setweight(to_tsvector('russian', COALESCE(title, '')), 'A') ||
      setweight(to_tsvector('russian', COALESCE(short_description, '')), 'B') ||
      setweight(to_tsvector('russian', COALESCE(full_description, '')), 'C');
    
    UPDATE gallery SET search_vector = 
      setweight(to_tsvector('russian', COALESCE(title, '')), 'A') ||
      setweight(to_tsvector('russian', COALESCE(description, '')), 'B') ||
      setweight(to_tsvector('russian', COALESCE(car_brand, '')), 'A') ||
      setweight(to_tsvector('russian', COALESCE(car_model, '')), 'A');
    
    UPDATE reviews SET search_vector = 
      setweight(to_tsvector('russian', COALESCE(customer_name, '')), 'A') ||
      setweight(to_tsvector('russian', COALESCE(text, '')), 'B');
    
    -- Создаем GIN индексы для быстрого полнотекстового поиска
    CREATE INDEX IF NOT EXISTS idx_services_search_vector 
    ON services USING gin(search_vector);
    
    CREATE INDEX IF NOT EXISTS idx_gallery_search_vector 
    ON gallery USING gin(search_vector);
    
    CREATE INDEX IF NOT EXISTS idx_reviews_search_vector 
    ON reviews USING gin(search_vector);
    
    -- ============================================
    -- ИНДЕКСЫ ДЛЯ БЫСТРОЙ СОРТИРОВКИ
    -- ============================================
    
    -- Сортировка по популярности (просмотры)
    CREATE INDEX IF NOT EXISTS idx_gallery_views_count 
    ON gallery (views_count DESC, is_published);
    
    -- Сортировка по стоимости работ
    CREATE INDEX IF NOT EXISTS idx_gallery_work_cost 
    ON gallery (work_cost DESC, is_published);
    
    -- Сортировка по длительности работ
    CREATE INDEX IF NOT EXISTS idx_gallery_work_duration 
    ON gallery (work_duration_days DESC, is_published);
  `);
};

exports.down = function(knex) {
  return knex.raw(`
    DROP INDEX IF EXISTS idx_services_search_vector;
    DROP INDEX IF EXISTS idx_gallery_search_vector;
    DROP INDEX IF EXISTS idx_reviews_search_vector;
    DROP INDEX IF EXISTS idx_gallery_views_count;
    DROP INDEX IF EXISTS idx_gallery_work_cost;
    DROP INDEX IF EXISTS idx_gallery_work_duration;
    
    DROP TRIGGER IF EXISTS services_search_vector_trigger ON services;
    DROP TRIGGER IF EXISTS gallery_search_vector_trigger ON gallery;
    DROP TRIGGER IF EXISTS reviews_search_vector_trigger ON reviews;
    
    DROP FUNCTION IF EXISTS services_search_vector_update();
    DROP FUNCTION IF EXISTS gallery_search_vector_update();
    DROP FUNCTION IF EXISTS reviews_search_vector_update();
    
    ALTER TABLE services DROP COLUMN IF EXISTS search_vector;
    ALTER TABLE gallery DROP COLUMN IF EXISTS search_vector;
    ALTER TABLE reviews DROP COLUMN IF EXISTS search_vector;
  `);
};