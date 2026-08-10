const knex = require('../db/knex');
const logger = require('../utils/logger');

// Транслитерация для slug
function transliterate(text) {
  const ru = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh',
    'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
    'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
    'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
  };
  
  return text
    .toLowerCase()
    .split('')
    .map(char => ru[char] || char)
    .join('')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

// Генерация уникального slug
async function generateUniqueSlug(title, excludeId = null) {
  let slug = transliterate(title);
  let counter = 1;
  let uniqueSlug = slug;
  
  while (true) {
    const query = knex('gallery').where('slug', uniqueSlug);
    if (excludeId) {
      query.whereNot('id', excludeId);
    }
    
    const existing = await query.first();
    if (!existing) break;
    
    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }
  
  return uniqueSlug;
}

// Вспомогательная функция для получения имени пользователя
function getUserName(req) {
  if (req.session && req.session.user) {
    return req.session.user.name || req.session.user.email || 'Администратор';
  }
  return 'Администратор';
}

// GET /admin/gallery - список работ
exports.getGallery = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 20;
    const offset = (page - 1) * limit;
    
    const gallery = await knex('gallery')
      .select(
        'gallery.*',
        'services.title as service_title',
        knex.raw(`
          (SELECT thumbnail_url FROM gallery_images 
           WHERE gallery_id = gallery.id AND image_type = 'after' 
           ORDER BY sort_order LIMIT 1) as preview_image
        `)
      )
      .leftJoin('services', 'gallery.service_id', 'services.id')
      .orderBy('gallery.created_at', 'desc')
      .limit(limit)
      .offset(offset);
    
    const totalCount = await knex('gallery').count('* as count').first();
    const totalPages = Math.ceil(totalCount.count / limit);
    
    res.render('admin/gallery/index', {
      title: 'Управление галереей',
      userName: getUserName(req),
      gallery,
      currentPage: page,
      totalPages,
      success: req.query.success || null,
      error: req.query.error || null,
      currentPath: req.originalUrl.split('?')[0],
      csrfToken: res.locals.csrfToken
    });
  } catch (error) {
    logger.error('Ошибка загрузки галереи:', error);
    res.render('admin/gallery/index', {
      title: 'Управление галереей',
      userName: getUserName(req),
      gallery: [],
      currentPage: 1,
      totalPages: 1,
      error: 'Ошибка загрузки галереи',
      currentPath: req.originalUrl.split('?')[0],
      csrfToken: res.locals.csrfToken
    });
  }
};

// GET /admin/gallery/new - форма создания
exports.getGalleryForm = async (req, res) => {
  try {
    const services = await knex('services')
      .select('id', 'title')
      .where('is_active', true)
      .orderBy('sort_order');
    
    res.render('admin/gallery/form', {
      title: 'Добавить работу',
      userName: getUserName(req),
      services,
      gallery: null,
      success: req.query.success || null,
      error: req.query.error || null,
      currentPath: req.originalUrl.split('?')[0],
      csrfToken: res.locals.csrfToken
    });
  } catch (error) {
    logger.error('Ошибка загрузки формы:', error);
    res.redirect('/admin/gallery?error=Ошибка загрузки формы');
  }
};

// GET /admin/gallery/:id/edit - форма редактирования
exports.getGalleryEditForm = async (req, res) => {
  try {
    const galleryId = parseInt(req.params.id);
    
    const gallery = await knex('gallery')
      .select('*')
      .where('id', galleryId)
      .first();
    
    if (!gallery) {
      return res.redirect('/admin/gallery?error=Работа не найдена');
    }
    
    const images = await knex('gallery_images')
      .select('*')
      .where('gallery_id', galleryId)
      .orderBy('sort_order');
    
    const services = await knex('services')
      .select('id', 'title')
      .where('is_active', true)
      .orderBy('sort_order');
    
    res.render('admin/gallery/form', {
      title: 'Редактировать работу',
      userName: getUserName(req),
      services,
      gallery: { ...gallery, images },
      success: req.query.success || null,
      error: req.query.error || null,
      currentPath: req.originalUrl.split('?')[0],
      csrfToken: res.locals.csrfToken
    });
  } catch (error) {
    logger.error('Ошибка загрузки формы редактирования:', error);
    res.redirect('/admin/gallery?error=Ошибка загрузки формы');
  }
};

// POST /admin/gallery - создание работы
exports.createGalleryItem = async (req, res) => {
  try {
    const { title, description, service_id, duration_days, is_published } = req.body;
    
    if (!title) {
      return res.redirect('/admin/gallery/new?error=Заполните название работы');
    }
    
    const slug = await generateUniqueSlug(title);
    
    const [galleryId] = await knex('gallery').insert({
      title,
      slug,
      description: description || null,
      service_id: service_id ? parseInt(service_id) : null,
      duration_days: duration_days ? parseInt(duration_days) : null,
      is_published: is_published === 'on'
    }).returning('id');
    
    if (req.processedImages) {
      const imageInserts = [];
      
      if (req.processedImages.before) {
        imageInserts.push({
          gallery_id: galleryId.id,
          image_url: req.processedImages.before.thumbnail,
          thumbnail_url: req.processedImages.before.thumbnail,
          medium_url: req.processedImages.before.medium,
          full_url: req.processedImages.before.full,
          image_type: 'before',
          alt_text: `${title} - Фото До`,
          sort_order: 0
        });
      }
      
      if (req.processedImages.after) {
        imageInserts.push({
          gallery_id: galleryId.id,
          image_url: req.processedImages.after.thumbnail,
          thumbnail_url: req.processedImages.after.thumbnail,
          medium_url: req.processedImages.after.medium,
          full_url: req.processedImages.after.full,
          image_type: 'after',
          alt_text: `${title} - Фото После`,
          sort_order: 1
        });
      }
      
      if (imageInserts.length > 0) {
        await knex('gallery_images').insert(imageInserts);
      }
    }
    
    logger.info(`Создана работа галереи: ${title} (ID: ${galleryId.id})`);
    res.redirect('/admin/gallery?success=Работа успешно добавлена');
  } catch (error) {
    logger.error('Ошибка создания работы:', error);
    res.redirect('/admin/gallery/new?error=Ошибка создания работы');
  }
};

// POST /admin/gallery/:id - обновление работы
exports.updateGalleryItem = async (req, res) => {
  try {
    const galleryId = parseInt(req.params.id);
    const { title, description, service_id, duration_days, is_published } = req.body;
    
    if (!title) {
      return res.redirect(`/admin/gallery/${galleryId}/edit?error=Заполните название работы`);
    }
    
    const slug = await generateUniqueSlug(title, galleryId);
    
    await knex('gallery')
      .where('id', galleryId)
      .update({
        title,
        slug,
        description: description || null,
        service_id: service_id ? parseInt(service_id) : null,
        duration_days: duration_days ? parseInt(duration_days) : null,
        is_published: is_published === 'on',
        updated_at: knex.fn.now()
      });
    
    if (req.processedImages) {
      const imageInserts = [];
      
      if (req.processedImages.before) {
        await knex('gallery_images')
          .where({ gallery_id: galleryId, image_type: 'before' })
          .del();
        
        imageInserts.push({
          gallery_id: galleryId,
          image_url: req.processedImages.before.thumbnail,
          thumbnail_url: req.processedImages.before.thumbnail,
          medium_url: req.processedImages.before.medium,
          full_url: req.processedImages.before.full,
          image_type: 'before',
          alt_text: `${title} - Фото До`,
          sort_order: 0
        });
      }
      
      if (req.processedImages.after) {
        await knex('gallery_images')
          .where({ gallery_id: galleryId, image_type: 'after' })
          .del();
        
        imageInserts.push({
          gallery_id: galleryId,
          image_url: req.processedImages.after.thumbnail,
          thumbnail_url: req.processedImages.after.thumbnail,
          medium_url: req.processedImages.after.medium,
          full_url: req.processedImages.after.full,
          image_type: 'after',
          alt_text: `${title} - Фото После`,
          sort_order: 1
        });
      }
      
      if (imageInserts.length > 0) {
        await knex('gallery_images').insert(imageInserts);
      }
    }
    
    logger.info(`Обновлена работа галереи: ${title} (ID: ${galleryId})`);
    res.redirect('/admin/gallery?success=Работа успешно обновлена');
  } catch (error) {
    logger.error('Ошибка обновления работы:', error);
    res.redirect(`/admin/gallery/${galleryId}/edit?error=Ошибка обновления работы`);
  }
};

// POST /admin/gallery/:id/delete - удаление работы
exports.deleteGalleryItem = async (req, res) => {
  try {
    const galleryId = parseInt(req.params.id);
    
    const gallery = await knex('gallery')
      .select('*')
      .where('id', galleryId)
      .first();
    
    if (!gallery) {
      return res.redirect('/admin/gallery?error=Работа не найдена');
    }
    
    await knex('gallery')
      .where('id', galleryId)
      .del();
    
    logger.info(`Удалена работа галереи: ${gallery.title} (ID: ${galleryId})`);
    res.redirect('/admin/gallery?success=Работа успешно удалена');
  } catch (error) {
    logger.error('Ошибка удаления работы:', error);
    res.redirect('/admin/gallery?error=Ошибка удаления работы');
  }
};