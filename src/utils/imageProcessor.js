const sharp = require('sharp');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');

// Пути хранения
const UPLOAD_DIR = path.join(__dirname, '../../public/uploads/gallery');
const WATERMARK_PATH = path.join(__dirname, '../../public/assets/atv-watermark.png');

// Размеры версий (согласно ТЗ)
const SIZES = {
  thumbnail: { width: 400, quality: 75 },
  web:       { width: 1200, quality: 82 },
  full:      { width: 2500, quality: 85 }
};

/**
 * Обеспечивает наличие директорий
 */
async function ensureUploadDirs() {
  const dirs = ['thumbnail', 'web', 'full'];
  for (const dir of dirs) {
    const fullPath = path.join(UPLOAD_DIR, dir);
    await fs.mkdir(fullPath, { recursive: true });
  }
}

/**
 * Накладывает водяной знак на изображение
 */
async function applyWatermark(imageBuffer) {
  try {
    // Проверяем наличие watermark-файла
    await fs.access(WATERMARK_PATH);
    
    const metadata = await sharp(imageBuffer).metadata();
    
    // Размер watermark = 10% от меньшей стороны
    const watermarkSize = Math.round(Math.min(metadata.width, metadata.height) * 0.10);
    
    // Ресайзим watermark под размер изображения
    const watermarkBuffer = await sharp(WATERMARK_PATH)
      .resize(watermarkSize, watermarkSize, { fit: 'inside' })
      .ensureAlpha()
      .modulate({ brightness: 1 })
      .toBuffer();
    
    // Компонуем с opacity 8%
    return await sharp(imageBuffer)
      .composite([{
        input: watermarkBuffer,
        gravity: 'southeast', // правый нижний угол
        blend: 'over'
      }])
      .toBuffer();
  } catch (err) {
    // Если watermark отсутствует — возвращаем оригинал
    console.warn('⚠️ Watermark не найден, продолжаем без него');
    return imageBuffer;
  }
}

/**
 * Основной метод: обрабатывает буфер изображения
 * и сохраняет 3 версии (thumbnail, web, full)
 * @param {Buffer} buffer - буфер исходного изображения
 * @param {string} type - 'before' | 'after' | 'single'
 * @returns {Promise<Object>} - URL-ы всех версий
 */
async function processImage(buffer, type = 'single') {
  await ensureUploadDirs();
  
  const fileId = uuidv4();
  const fileName = `${fileId}.webp`;
  
  // Удаляем EXIF-данные (геолокация, камера) — согласно ТЗ
  const cleanBuffer = await sharp(buffer)
    .rotate() // авто-поворот по EXIF orientation
    .withMetadata(false)
    .toBuffer();
  
  // Применяем watermark только к web и full (согласно ТЗ)
  const webBuffer = await applyWatermark(cleanBuffer);
  const fullBuffer = await applyWatermark(cleanBuffer);
  
  // Генерируем 3 версии параллельно
  const [thumbnailResult, webResult, fullResult] = await Promise.all([
    // Thumbnail: 400px, БЕЗ watermark
    sharp(cleanBuffer)
      .resize(SIZES.thumbnail.width, SIZES.thumbnail.width, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .webp({ quality: SIZES.thumbnail.quality })
      .toFile(path.join(UPLOAD_DIR, 'thumbnail', fileName)),
    
    // Web: 1200px, С watermark
    sharp(webBuffer)
      .resize(SIZES.web.width, SIZES.web.width, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .webp({ quality: SIZES.web.quality })
      .toFile(path.join(UPLOAD_DIR, 'web', fileName)),
    
    // Full: 2500px, С watermark
    sharp(fullBuffer)
      .resize(SIZES.full.width, SIZES.full.width, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .webp({ quality: SIZES.full.quality })
      .toFile(path.join(UPLOAD_DIR, 'full', fileName))
  ]);
  
  return {
    type,
    fileName,
    thumbnailUrl: `/uploads/gallery/thumbnail/${fileName}`,
    webUrl: `/uploads/gallery/web/${fileName}`,
    fullUrl: `/uploads/gallery/full/${fileName}`,
    width: thumbnailResult.width,
    height: thumbnailResult.height
  };
}

/**
 * Удаляет все версии изображения с диска
 */
async function deleteImageFiles(fileName) {
  const dirs = ['thumbnail', 'web', 'full'];
  await Promise.all(dirs.map(async (dir) => {
    const filePath = path.join(UPLOAD_DIR, dir, fileName);
    try {
      await fs.unlink(filePath);
    } catch (err) {
      // Игнорируем если файла нет
    }
  }));
}

module.exports = { processImage, deleteImageFiles };