const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const { logger } = require('../utils/logger');

// Папка для загрузок
const UPLOAD_DIR = path.join(__dirname, '../../public/uploads/gallery');

// Гарантируем существование папок
(async () => {
  try {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.mkdir(path.join(UPLOAD_DIR, 'temp'), { recursive: true });
    await fs.mkdir(path.join(UPLOAD_DIR, 'before'), { recursive: true });
    await fs.mkdir(path.join(UPLOAD_DIR, 'after'), { recursive: true });
  } catch (error) {
    logger.error('Failed to create upload directories', { error: error.message });
  }
})();

/**
 * Конфигурация Multer
 */
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const tempDir = path.join(UPLOAD_DIR, 'temp');
    try {
      await fs.mkdir(tempDir, { recursive: true });
      cb(null, tempDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

/**
 * Фильтр файлов: только изображения
 */
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Допустимы только файлы JPEG, PNG и WebP'), false);
  }
};

/**
 * Multer instance с ОТДЕЛЬНЫМИ полями для ДО и ПОСЛЕ
 */
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15MB
    files: 2
  }
});

/**
 * Middleware для обработки изображений через Sharp
 */
const processImages = async (req, res, next) => {
  const files = req.files || {};
  const beforeFile = files.image_before?.[0];
  const afterFile = files.image_after?.[0];
  
  // Если файлов нет - пропускаем (для редактирования без замены фото)
  if (!beforeFile && !afterFile) {
    req.processedFiles = { before: null, after: null };
    return next();
  }
  
  try {
    const processedFiles = { before: null, after: null };
    
    // Обработка фото "ДО"
    if (beforeFile) {
      processedFiles.before = await processSingleImage(beforeFile, 'before');
    }
    
    // Обработка фото "ПОСЛЕ"
    if (afterFile) {
      processedFiles.after = await processSingleImage(afterFile, 'after');
    }
    
    req.processedFiles = processedFiles;
    
    logger.info('Images processed successfully', {
      before: !!processedFiles.before,
      after: !!processedFiles.after,
      userId: req.session?.userId
    });
    
    next();
  } catch (error) {
    logger.error('Image processing error', {
      error: error.message,
      stack: error.stack
    });
    
    // Удаляем временные файлы при ошибке
    if (beforeFile) {
      try { await fs.unlink(beforeFile.path); } catch (e) {}
    }
    if (afterFile) {
      try { await fs.unlink(afterFile.path); } catch (e) {}
    }
    
    next(error);
  }
};

/**
 * Обработка одного изображения
 */
async function processSingleImage(file, type) {
  const originalPath = file.path;
  const baseName = `${type}_${uuidv4()}`;
  const outputDir = path.join(UPLOAD_DIR, type);
  
  // Пути для разных размеров
  const thumbnailPath = path.join(outputDir, `${baseName}_thumb.webp`);
  const webPath = path.join(outputDir, `${baseName}_web.webp`);
  const fullPath = path.join(outputDir, `${baseName}_full.webp`);
  
  try {
    // 1. Thumbnail (400px)
    await sharp(originalPath)
      .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 75 })
      .toFile(thumbnailPath);
    
    // 2. Web версия (1200px) + водяной знак
    await sharp(originalPath)
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(webPath);
    
    await addWatermark(webPath, webPath);
    
    // 3. Full версия (2500px) + водяной знак
    await sharp(originalPath)
      .resize(2500, 2500, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toFile(fullPath);
    
    await addWatermark(fullPath, fullPath);
    
    // Удаляем временный файл
    await fs.unlink(originalPath);
    
    return {
      filename: baseName,
      type: type,
      thumbnail: `/uploads/gallery/${type}/${baseName}_thumb.webp`,
      web: `/uploads/gallery/${type}/${baseName}_web.webp`,
      full: `/uploads/gallery/${type}/${baseName}_full.webp`,
      original: file.originalname
    };
    
  } catch (error) {
    // Удаляем временный файл при ошибке
    try { await fs.unlink(originalPath); } catch (e) {}
    throw error;
  }
}

/**
 * Наложение водяного знака
 */
async function addWatermark(inputPath, outputPath) {
  try {
    const metadata = await sharp(inputPath).metadata();
    const watermarkSize = Math.min(150, Math.floor(metadata.width * 0.1));
    
    const svgText = `
      <svg width="${watermarkSize * 2}" height="${watermarkSize}">
        <text 
          x="100%" 
          y="90%" 
          font-family="Arial, sans-serif" 
          font-size="${watermarkSize * 0.6}" 
          font-weight="bold"
          fill="white"
          opacity="0.15"
          text-anchor="end"
        >
          AutoTeamVologda
        </text>
      </svg>
    `;
    
    await sharp(inputPath)
      .composite([{
        input: Buffer.from(svgText),
        gravity: 'southeast',
        blend: 'over'
      }])
      .toFile(outputPath + '.tmp');
    
    await fs.rename(outputPath + '.tmp', outputPath);
    
  } catch (error) {
    logger.warn('Failed to add watermark', {
      error: error.message,
      file: inputPath
    });
  }
}

module.exports = {
  upload: upload.fields([
    { name: 'image_before', maxCount: 1 },
    { name: 'image_after', maxCount: 1 }
  ]),
  processImages
};