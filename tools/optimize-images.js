// Конвертирует исходники из assets-src/ в оптимизированные WebP (public/images/site)
// Запуск: node tools/optimize-images.js
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const SRC = path.join(__dirname, '..', 'assets-src');
const OUT = path.join(__dirname, '..', 'public', 'images', 'site');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  for (const file of fs.readdirSync(SRC).filter((f) => /\.(png|jpe?g)$/i.test(f))) {
    const name = file.replace(/\.\w+$/, '');
    for (const w of [1600, 800]) {
      const suffix = w === 1600 ? '' : '-sm';
      await sharp(path.join(SRC, file))
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: w === 1600 ? 84 : 76 })
        .toFile(path.join(OUT, `${name}${suffix}.webp`));
    }
    console.log('✓', name);
  }
})();
