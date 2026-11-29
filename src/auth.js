// Пароль владельца для входа в админку.
//
// Откуда берётся пароль (по приоритету):
//  1. Пароль, который владелец сам задал в админке («Сменить пароль») → data/auth.json (хранится только хэш).
//  2. ADMIN_PASSWORD из .env (временный пароль от разработчика).
//  3. Если не задано ничего — сайт САМ создаёт пароль при первом запуске и кладёт его
//     в файл data/admin-password.txt (и печатает в консоль). Вход в админку не бывает «отключён».
//
// Забыли пароль → удалите data/auth.json. Снова заработает пароль из .env,
// а если его нет — появится новый файл data/admin-password.txt.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const store = require('./store');

const AUTH_FILE = path.join(store.DATA_DIR, 'auth.json');
const PLAIN_FILE = path.join(store.DATA_DIR, 'admin-password.txt');

const envPassword = () => String(process.env.ADMIN_PASSWORD || '').trim();

function readAuth() {
  try {
    const a = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8'));
    return a && a.hash && a.salt ? a : null;
  } catch {
    return null;
  }
}

function writeAuth(pw, extra = {}) {
  fs.mkdirSync(store.DATA_DIR, { recursive: true });
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pw), salt, 32);
  fs.writeFileSync(
    AUTH_FILE,
    JSON.stringify({ salt: salt.toString('hex'), hash: hash.toString('hex'), changed: new Date().toISOString(), ...extra }),
    { mode: 0o600 }
  );
}

// Простой для ввода с телефона пароль: без похожих символов (0/O, 1/l), группами через дефис
function generatePassword() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const part = () => Array.from(crypto.randomBytes(4), (b) => abc[b % abc.length]).join('');
  return `atv-${part()}-${part()}`;
}

// Какой пароль сейчас действует: 'owner' | 'env' | 'auto'
function source() {
  const auth = readAuth();
  if (auth && !auth.auto) return 'owner';
  if (envPassword()) return 'env'; // пароль из .env важнее автоматически созданного
  if (auth && auth.auto) return 'auto';
  return null;
}

// Гарантирует, что пароль есть. Возвращает созданный пароль (если создан сейчас) или null.
function ensurePassword() {
  if (source()) return null;
  const pw = generatePassword();
  writeAuth(pw, { auto: true });
  fs.writeFileSync(
    PLAIN_FILE,
    [
      'Пароль для входа в админку сайта AutoTeamVologda',
      '',
      `    ${pw}`,
      '',
      'Вход: откройте адрес сайта и допишите /vhod  (например: https://autoteamvologda.ru/vhod)',
      'После входа смените пароль на свой: раздел «Сменить пароль». Этот файл после смены удалится сам.',
      '',
    ].join('\n'),
    { mode: 0o600 }
  );
  console.log(`ATV: пароль для админки создан автоматически: ${pw}  (сохранён в ${PLAIN_FILE})`);
  return pw;
}

function checkPassword(input) {
  const given = String(input ?? '').trim();
  if (!given) return false;
  const src = source();
  if (src === 'owner' || src === 'auto') {
    const auth = readAuth();
    const got = crypto.scryptSync(given, Buffer.from(auth.salt, 'hex'), 32);
    return crypto.timingSafeEqual(got, Buffer.from(auth.hash, 'hex'));
  }
  if (src === 'env') {
    const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
    return crypto.timingSafeEqual(sha(given), sha(envPassword()));
  }
  return false;
}

// Владелец задал свой пароль: он перекрывает .env, старый файл с паролем больше не нужен
function setPassword(pw) {
  writeAuth(String(pw).trim());
  try { fs.unlinkSync(PLAIN_FILE); } catch { /* файла не было */ }
}

module.exports = { ensurePassword, checkPassword, setPassword, source, AUTH_FILE, PLAIN_FILE };
