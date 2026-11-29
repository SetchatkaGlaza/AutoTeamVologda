// Загрузка фото из админки: принимаем фото с телефона, поворачиваем по EXIF,
// удаляем метаданные (в т.ч. GPS) и сохраняем две копии WebP — 1600px и 800px.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');
const { UPLOAD_DIR } = require('./store');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 12 },
  fileFilter: (req, file, cb) => {
    if (/^image\/(jpeg|png|webp|heic|heif|avif|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Можно загружать только изображения (JPG, PNG, WebP, HEIC)'));
  },
});

async function saveImage(file) {
  if (!file || !file.buffer?.length) return null;
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
  const base = sharp(file.buffer, { failOn: 'none' }).rotate();
  await base.clone().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(UPLOAD_DIR, `${name}.webp`));
  await base.clone().resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true }).webp({ quality: 74 }).toFile(path.join(UPLOAD_DIR, `${name}-sm.webp`));
  return `/uploads/${name}.webp`;
}

function removeImage(src) {
  if (!src || !src.startsWith('/uploads/')) return;
  const file = path.basename(src);
  for (const f of [file, file.replace(/\.webp$/, '-sm.webp')]) {
    fs.rm(path.join(UPLOAD_DIR, f), { force: true }, () => {});
  }
}

module.exports = { upload, saveImage, removeImage };
