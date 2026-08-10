// src/services/imageService.js
const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const UPLOAD_DIR = path.join(__dirname, '../../public/uploads/gallery');
const WATERMARK_PATH = path.join(__dirname, '../../public/images/watermark.png'); // Логотип ATV

// Убедимся, что папка существует
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Обрабатывает загруженное изображение: создает 3 версии и накладывает вотермарк
 * @param {Buffer} fileBuffer - Буфер файла из multer
 * @param {string} filename - Уникальное имя файла (без расширения)
 * @returns {Promise<Object>} - Пути к созданным файлам
 */
exports.processImage = async (fileBuffer, filename) => {
  const paths = {
    thumbnail: null,
    medium: null,
    full: null,
  };

  try {
    // 1. Thumbnail (400px, качество 75)
    await sharp(fileBuffer)
      .resize(400, 400, { fit: 'inside' })
      .webp({ quality: 75 })
      .toFile(path.join(UPLOAD_DIR, `${filename}-thumb.webp`));
    paths.thumbnail = `/uploads/gallery/${filename}-thumb.webp`;

    // 2. Medium (1200px, качество 82) + Вотермарк
    let mediumPipeline = sharp(fileBuffer).resize(1200, 1200, { fit: 'inside' }).webp({ quality: 82 });
    
    // Накладываем вотермарк, если файл существует
    if (fs.existsSync(WATERMARK_PATH)) {
      const watermark = await sharp(WATERMARK_PATH).resize(150).toBuffer();
      mediumPipeline = mediumPipeline.composite([{
        input: watermark,
        gravity: 'southeast',
        top: 20,
        right: 20,
        opacity: 0.1 // 10% прозрачности по ТЗ
      }]);
    }
    
    await mediumPipeline.toFile(path.join(UPLOAD_DIR, `${filename}-medium.webp`));
    paths.medium = `/uploads/gallery/${filename}-medium.webp`;

    // 3. Full (2500px, качество 85) + Вотермарк
    let fullPipeline = sharp(fileBuffer).resize(2500, 2500, { fit: 'inside' }).webp({ quality: 85 });
    
    if (fs.existsSync(WATERMARK_PATH)) {
      const watermark = await sharp(WATERMARK_PATH).resize(200).toBuffer();
      fullPipeline = fullPipeline.composite([{
        input: watermark,
        gravity: 'southeast',
        top: 30,
        right: 30,
        opacity: 0.1
      }]);
    }

    await fullPipeline.toFile(path.join(UPLOAD_DIR, `${filename}-full.webp`));
    paths.full = `/uploads/gallery/${filename}-full.webp`;

    return paths;
  } catch (error) {
    console.error('Image processing error:', error);
    throw error;
  }
};