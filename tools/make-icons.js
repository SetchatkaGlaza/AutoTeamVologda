// Генерация иконок и OG-картинки из логотипа: node tools/make-icons.js
// Стиль v3: чёрный логотип на светлой «бумаге», как в оригинале.
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const full = fs.readFileSync(path.join(ROOT, 'public/images/logo/atv-full.svg'), 'utf8');
const inner = full.replace(/^[\s\S]*?<g/, '<g').replace(/<\/svg>\s*$/, '');
const VB_FULL = '127 184.1 246 183.8';
const VB_ATV = '127 184.1 246 99.9';
const atvOnly = (() => {
  const paths = [...full.matchAll(/<path[^>]*\sd="[^"]+"[^>]*\/>/g)].map((m) => m[0]).slice(0, 3);
  return `<g transform="translate(0,500) scale(0.1,-0.1)">${paths.join('')}</g>`;
})();
const PAPER = '#f4f4f1';
const INK = '#0f1013';

async function favicon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${INK}"/><svg x="8" y="21.5" width="48" height="19.5" viewBox="${VB_ATV}" fill="#fff">${atvOnly}</svg></svg>`;
  fs.writeFileSync(path.join(ROOT, 'public/favicon.svg'), svg);
  await sharp(Buffer.from(svg), { density: 300 }).resize(48, 48).png().toFile(path.join(ROOT, 'public/favicon.ico'));
}

async function appleIcon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180" viewBox="0 0 180 180">
  <rect width="180" height="180" fill="${PAPER}"/>
  <svg x="30" y="36" width="120" height="108" viewBox="${VB_FULL}" fill="${INK}">${inner}</svg></svg>`;
  await sharp(Buffer.from(svg), { density: 300 }).resize(180, 180).png().toFile(path.join(ROOT, 'public/apple-touch-icon.png'));
}

async function og() {
  const W = 1200;
  const H = 630;
  const photo = await sharp(path.join(ROOT, 'public/images/site/hero.webp')).resize(560, H, { fit: 'contain', background: '#ffffff' }).toBuffer();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="${PAPER}"/>
  <svg x="72" y="64" width="200" height="149" viewBox="${VB_FULL}" fill="${INK}">${inner}</svg>
  <text x="72" y="300" font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="700" fill="${INK}">Кузовной ремонт</text>
  <text x="72" y="356" font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="700" fill="${INK}">и покраска</text>
  <text x="72" y="412" font-family="Arial, Helvetica, sans-serif" font-size="46" font-weight="700" fill="${INK}">в Вологде</text>
  <text x="72" y="462" font-family="Arial, Helvetica, sans-serif" font-size="23" fill="#6c7079">Возвращаем автомобилям новую жизнь</text>
  <rect x="72" y="505" width="440" height="64" rx="32" fill="#1f5bff"/>
  <text x="292" y="547" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="27" font-weight="700" fill="#fff">+7 (999) 790-90-91</text>
  </svg>`;
  await sharp(Buffer.from(svg)).composite([{ input: photo, left: W - 560, top: 0 }]).jpeg({ quality: 84, mozjpeg: true }).toFile(path.join(ROOT, 'public/images/og.jpg'));
}

Promise.all([favicon(), appleIcon(), og()]).then(() => console.log('icons ok'));
