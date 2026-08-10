const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');

// Конфигурация multer для загрузки в память
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Недопустимый формат файла. Разрешены только JPG, PNG, WebP, HEIC'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024 // 15MB
  }
});

// Папки для сохранения
const UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'gallery');
const WATERMARK_PATH = path.join(process.cwd(), 'public', 'assets', 'watermark-atv.png');

// Создание директорий если их нет
async function ensureUploadDirs() {
  const dirs = [
    path.join(UPLOAD_DIR, 'thumbnail'),
    path.join(UPLOAD_DIR, 'medium'),
    path.join(UPLOAD_DIR, 'full')
  ];
  
  for (const dir of dirs) {
    await fs.mkdir(dir, { recursive: true });
  }
}

// Обработка одного изображения
async function processImage(buffer, fileName, applyWatermark = false) {
  const baseName = path.parse(fileName).name;
  const fileUUID = uuidv4();
  const ext = '.webp';
  
  const paths = {
    thumbnail: path.join(UPLOAD_DIR, 'thumbnail', `${fileUUID}${ext}`),
    medium: path.join(UPLOAD_DIR, 'medium', `${fileUUID}${ext}`),
    full: path.join(UPLOAD_DIR, 'full', `${fileUUID}${ext}`)
  };
  
  const urls = {
    thumbnail: `/uploads/gallery/thumbnail/${fileUUID}${ext}`,
    medium: `/uploads/gallery/medium/${fileUUID}${ext}`,
    full: `/uploads/gallery/full/${fileUUID}${ext}`
  };
  
  // Thumbnail (400px)
  await sharp(buffer)
    .resize(400, null, {
      withoutEnlargement: false,
      fit: 'inside'
    })
    .webp({ quality: 75 })
    .toFile(paths.thumbnail);
  
  // Medium (1200px)
  let mediumSharp = sharp(buffer)
    .resize(1200, null, {
      withoutEnlargement: false,
      fit: 'inside'
    });
  
  if (applyWatermark && await checkWatermarkExists()) {
    mediumSharp = mediumSharp.composite([{
      input: WATERMARK_PATH,
      gravity: 'southeast',
      opacity: 0.08
    }]);
  }
  
  await mediumSharp
    .webp({ quality: 82 })
    .toFile(paths.medium);
  
  // Full (2500px)
  let fullSharp = sharp(buffer)
    .resize(2500, null, {
      withoutEnlargement: false,
      fit: 'inside'
    });
  
  if (applyWatermark && await checkWatermarkExists()) {
    fullSharp = fullSharp.composite([{
      input: WATERMARK_PATH,
      gravity: 'southeast',
      opacity: 0.08
    }]);
  }
  
  await fullSharp
    .webp({ quality: 85 })
    .toFile(paths.full);
  
  return urls;
}

// Проверка существования водяного знака
async function checkWatermarkExists() {
  try {
    await fs.access(WATERMARK_PATH);
    return true;
  } catch {
    return false;
  }
}

// Middleware для обработки загруженных изображений
const processGalleryImages = async (req, res, next) => {
  try {
    await ensureUploadDirs();
    
    if (!req.files || (!req.files.image_before && !req.files.image_after)) {
      return next();
    }
    
    const processedImages = {};
    
    // Обработка фото "До"
    if (req.files.image_before && req.files.image_before[0]) {
      const file = req.files.image_before[0];
      processedImages.before = await processImage(
        file.buffer,
        file.originalname,
        true // вотермарк
      );
    }
    
    // Обработка фото "После"
    if (req.files.image_after && req.files.image_after[0]) {
      const file = req.files.image_after[0];
      processedImages.after = await processImage(
        file.buffer,
        file.originalname,
        true // вотермарк
      );
    }
    
    req.processedImages = processedImages;
    next();
  } catch (error) {
    console.error('Ошибка обработки изображений:', error);
    next(error);
  }
};

module.exports = {
  upload,
  processGalleryImages,
  processImage
};