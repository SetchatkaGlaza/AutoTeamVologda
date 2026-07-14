// src/db/seeds/012_add_my_gallery.js
exports.seed = async function(knex) {
  // Получаем ID последней работы
  const lastWork = await knex('gallery').max('id as max_id').first();
  let nextId = (lastWork.max_id || 0) + 1;
  
  // Добавляем новые работы
  const works = [
    {
      id: nextId++,
      title: 'Покраска Audi A6 в черный',
      slug: 'pokraska-audi-a6-v-chernyy',
      description: 'Полная перекраска кузова Audi A6 2020 года. Компьютерный подбор цвета, покраска в камере с ИК-сушкой.',
      category_id: 1, // Покраска
      service_id: 1,
      car_brand: 'Audi',
      car_model: 'A6',
      work_duration_days: 7,
      work_cost: 95000,
      is_published: true,
      is_featured: true,
      views_count: 0,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: nextId++,
      title: 'Переварка порогов Lada Granta',
      slug: 'perevarka-porogov-lada-granta',
      description: 'Полная замена гнилых порогов с усилением. Антикоррозийная обработка, покраска.',
      category_id: 2, // Сварка
      service_id: 2,
      car_brand: 'Lada',
      car_model: 'Granta',
      work_duration_days: 4,
      work_cost: 28000,
      is_published: true,
      is_featured: false,
      views_count: 0,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ];
  
  await knex('gallery').insert(works);
  
  // Добавляем изображения (заглушки)
  const images = [];
  works.forEach(work => {
    images.push(
      {
        gallery_id: work.id,
        image_type: 'before',
        file_path: `/uploads/gallery/${work.slug}-before.jpg`,
        file_path_webp: `/uploads/gallery/${work.slug}-before.webp`,
        file_path_thumb: `/uploads/gallery/${work.slug}-before-thumb.jpg`,
        file_path_watermarked: `/uploads/gallery/${work.slug}-before-watermarked.jpg`,
        width: 1920,
        height: 1080,
        file_size: 245000,
        mime_type: 'image/jpeg',
        sort_order: 1,
        alt_text: `${work.title} - до ремонта`,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        gallery_id: work.id,
        image_type: 'after',
        file_path: `/uploads/gallery/${work.slug}-after.jpg`,
        file_path_webp: `/uploads/gallery/${work.slug}-after.webp`,
        file_path_thumb: `/uploads/gallery/${work.slug}-after-thumb.jpg`,
        file_path_watermarked: `/uploads/gallery/${work.slug}-after-watermarked.jpg`,
        width: 1920,
        height: 1080,
        file_size: 267000,
        mime_type: 'image/jpeg',
        sort_order: 1,
        alt_text: `${work.title} - после ремонта`,
        created_at: new Date(),
        updated_at: new Date(),
      }
    );
  });
  
  await knex('gallery_images').insert(images);
  
  console.log(`✅ Seed: добавлено ${works.length} новых работ в галерею`);
};