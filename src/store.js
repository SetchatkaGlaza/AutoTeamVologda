// Хранилище контента сайта: один JSON-файл + автоматические резервные копии.
// Никаких персональных данных клиентов здесь не хранится — только контент сайта.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const DEFAULT_FILE = path.join(ROOT, 'data', 'default-content.json');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const MAX_BACKUPS = 30;

for (const dir of [DATA_DIR, BACKUP_DIR, UPLOAD_DIR]) fs.mkdirSync(dir, { recursive: true });

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Добавляет в сохранённый контент ключи, которые появились в новой версии сайта
function withDefaults(target, defaults) {
  if (!isObj(defaults)) return target === undefined ? defaults : target;
  const out = isObj(target) ? { ...target } : {};
  for (const [k, v] of Object.entries(defaults)) {
    if (out[k] === undefined) out[k] = v;
    else if (isObj(v) && isObj(out[k])) out[k] = withDefaults(out[k], v);
  }
  return out;
}

// Встроенные картинки сайта (/images/site/…) могли смениться в новой версии.
// Если файла больше нет — подставляем картинку из контента по умолчанию (по id), иначе убираем ссылку.
const PUBLIC_DIR = path.join(ROOT, 'public');
const missingSiteImage = (src) =>
  typeof src === 'string' && src.startsWith('/images/site/') && !fs.existsSync(path.join(PUBLIC_DIR, src));

function fixSiteImages(content, defaults) {
  for (const key of ['services', 'works']) {
    const byId = new Map((defaults[key] || []).map((x) => [x.id, x]));
    for (const item of content[key] || []) {
      for (const field of ['image', 'before']) {
        const fallback = (byId.get(item.id) || {})[field];
        if (missingSiteImage(item[field]) && fallback && !missingSiteImage(fallback)) item[field] = fallback;
      }
    }
  }
  return content;
}

let cache = null;

function readDefaults() {
  return JSON.parse(fs.readFileSync(DEFAULT_FILE, 'utf8'));
}

function load() {
  const defaults = readDefaults();
  if (!fs.existsSync(CONTENT_FILE)) {
    fs.writeFileSync(CONTENT_FILE, JSON.stringify(defaults, null, 2));
    cache = defaults;
    return cache;
  }
  try {
    cache = fixSiteImages(withDefaults(JSON.parse(fs.readFileSync(CONTENT_FILE, 'utf8')), defaults), defaults);
  } catch (err) {
    console.error('[store] content.json повреждён, используется контент по умолчанию:', err.message);
    cache = defaults;
  }
  return cache;
}

function get() {
  return cache || load();
}

function backup(label = 'auto') {
  if (!fs.existsSync(CONTENT_FILE)) return;
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  fs.copyFileSync(CONTENT_FILE, path.join(BACKUP_DIR, `content-${stamp}-${label}.json`));
  const files = listBackups();
  files.slice(MAX_BACKUPS).forEach((f) => fs.rmSync(path.join(BACKUP_DIR, f.file), { force: true }));
}

function save(next) {
  backup();
  const tmp = `${CONTENT_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2));
  fs.renameSync(tmp, CONTENT_FILE);
  cache = next;
  return cache;
}

// Изменение контента через функцию-мутатор над копией
function update(mutator) {
  const draft = structuredClone(get());
  mutator(draft);
  return save(draft);
}

function listBackups() {
  return fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((file) => ({ file, mtime: fs.statSync(path.join(BACKUP_DIR, file)).mtime }))
    .sort((a, b) => b.mtime - a.mtime);
}

function restore(file) {
  const safe = path.basename(file);
  const full = path.join(BACKUP_DIR, safe);
  if (!fs.existsSync(full)) throw new Error('Копия не найдена');
  const data = JSON.parse(fs.readFileSync(full, 'utf8'));
  return save(withDefaults(data, readDefaults()));
}

function resetToDefaults() {
  backup('before-reset');
  return save(readDefaults());
}

const newId = (prefix) => `${prefix}${crypto.randomBytes(4).toString('hex')}`;

module.exports = {
  DATA_DIR,
  UPLOAD_DIR,
  get,
  load,
  save,
  update,
  listBackups,
  restore,
  resetToDefaults,
  newId,
};
