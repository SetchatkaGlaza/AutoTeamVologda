const multer = require('multer');

// Храним в памяти для обработки через sharp ДО записи на диск
const storage = multer.memoryStorage();

// Фильтр: только изображения, до 15 МБ
const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic'];
  
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Допустимы только изображения (JPG, PNG, WebP, HEIC)'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 МБ
    files: 10 // макс 10 файлов за раз
  }
});

module.exports = upload;