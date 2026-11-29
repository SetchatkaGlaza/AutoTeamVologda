// Конвертирует исходники из assets-src/ в оптимизированные WebP (public/images/site)
// Запуск: node tools/optimize-images.js
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const SRC = path.join(__dirname, '..', 'assets-src');
const OUT = path.join(__dirname, '..', 'public', 'images', 'site');
fs.mkdirSync(OUT, { recursive: true });

// Точечные правки отдельных кадров (функция получает путь к исходнику и возвращает sharp-объект).
const TWEAKS = {
  // Витрина стоит на всю ширину белой секции: кадрируем вокруг машины (на экране она крупнее)
  // и заменяем светлый нейтральный фон студии на чистый белый — без серых/жёлтых краёв.
  showcase: async (file) => {
    const crop = { left: 186, top: 150, width: 1191, height: 522 };
    const { data, info } = await sharp(file).extract(crop).raw().toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    // Маска фона: яркий и почти бесцветный пиксель → 255, иначе 0 (машина, тень, отражения остаются)
    const mask = Buffer.alloc(width * height);
    for (let i = 0, p = 0; p < width * height; p++, i += 3) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      mask[p] = mn >= 205 && mx - mn <= 16 ? 255 : 0;
    }
    const soft = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(6).extractChannel(0).raw().toBuffer();
    if (info.channels !== 3 || soft.length !== width * height) throw new Error("showcase: неожиданный формат кадра");
    for (let i = 0, p = 0; p < width * height; p++, i += 3) {
      const a = soft[p] / 255;
      for (let c = 0; c < 3; c++) data[i + c] = Math.round(data[i + c] * (1 - a) + 255 * a);
    }
    return sharp(data, { raw: { width, height, channels: 3 } });
  },
};

(async () => {
  for (const file of fs.readdirSync(SRC).filter((f) => /\.(png|jpe?g)$/i.test(f))) {
    const name = file.replace(/\.\w+$/, '');
    for (const w of [1600, 800]) {
      const suffix = w === 1600 ? '' : '-sm';
      const src = path.join(SRC, file);
      const img = TWEAKS[name] ? await TWEAKS[name](src) : sharp(src);
      await img
        .resize({ width: w, withoutEnlargement: !TWEAKS[name], kernel: "lanczos3" })
        .webp({ quality: w === 1600 ? 84 : 76 })
        .toFile(path.join(OUT, `${name}${suffix}.webp`));
    }
    console.log('✓', name);
  }
})();
