// Генерация apple-touch-icon и OG-картинки из логотипа: node tools/make-icons.js
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const full = fs.readFileSync(path.join(ROOT, 'public/images/logo/atv-full.svg'), 'utf8');
const inner = full.replace(/^[\s\S]*?<g/, '<g').replace(/<\/svg>\s*$/, '');
const grad = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2E7BFF"/><stop offset="1" stop-color="#3CD3FF"/></linearGradient></defs>';

async function appleIcon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">${grad}
  <rect width="180" height="180" fill="#07080b"/>
  <circle cx="90" cy="70" r="80" fill="#2E7BFF" opacity=".18"/>
  <svg x="22" y="28" width="136" height="103" viewBox="120 178 262 198" fill="url(#g)">${inner}</svg></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(path.join(ROOT, 'public/apple-touch-icon.png'));
}

async function og() {
  const W = 1200;
  const H = 630;
  const bg = await sharp(path.join(ROOT, 'public/images/site/hero-poster.webp')).resize(W, H, { fit: 'cover' }).modulate({ brightness: 0.55 }).toBuffer();
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${grad}
  <defs><linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="#07080b" stop-opacity=".95"/><stop offset=".65" stop-color="#07080b" stop-opacity=".35"/><stop offset="1" stop-color="#07080b" stop-opacity="0"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#fade)"/>
  <svg x="70" y="70" width="230" height="174" viewBox="120 178 262 198" fill="#fff">${inner}</svg>
  <text x="74" y="350" font-family="Arial, Helvetica, sans-serif" font-size="58" font-weight="700" fill="#fff">Кузовной ремонт</text>
  <text x="74" y="420" font-family="Arial, Helvetica, sans-serif" font-size="58" font-weight="700" fill="url(#g)">и покраска в Вологде</text>
  <text x="74" y="500" font-family="Arial, Helvetica, sans-serif" font-size="30" fill="#c9d1de">Возвращаем автомобилям новую жизнь</text>
  <rect x="74" y="535" width="380" height="2" fill="url(#g)"/>
  <text x="74" y="580" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="700" fill="#fff">+7 (999) 790-90-91 · ул. Саммера, 70</text>
  </svg>`;
  await sharp(bg).composite([{ input: Buffer.from(overlay) }]).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, 'public/images/og.jpg'));
}

Promise.all([appleIcon(), og()]).then(() => console.log('icons ok'));
