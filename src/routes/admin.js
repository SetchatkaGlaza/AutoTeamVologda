// Админ-панель: управление ТОЛЬКО контентом сайта (услуги, цены, работы, отзывы, контакты).
// Данных клиентов здесь нет и не будет — поэтому нет и обязанностей оператора ПДн.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const rateLimit = require('express-rate-limit');
const store = require('../store');
const { upload, saveImage, removeImage } = require('../upload');

const router = express.Router();

// ---------- утилиты разбора форм ----------
const str = (v, max = 5000) => String(v ?? '').trim().slice(0, max);
const num = (v) => {
  const n = Number(String(v ?? '').replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) && String(v ?? '').trim() !== '' ? n : null;
};
const bool = (v) => v === 'on' || v === '1' || v === 'true' || v === true;
const toArray = (v) => {
  if (Array.isArray(v)) return v.filter((x) => x !== undefined && x !== null);
  if (v && typeof v === 'object') {
    return Object.keys(v)
      .sort((a, b) => Number(a) - Number(b))
      .map((k) => v[k]);
  }
  return [];
};

const TRANSLIT = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' };
const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .split('')
    .map((c) => (TRANSLIT[c] !== undefined ? TRANSLIT[c] : c))
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

// ---------- пароль ----------
// Первый пароль задаётся в .env (ADMIN_PASSWORD). Владелец может сменить его в админке —
// тогда хэш нового пароля хранится в data/auth.json и имеет приоритет над .env.
const AUTH_FILE = path.join(store.DATA_DIR, 'auth.json');
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
function readAuth() {
  try {
    const a = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8'));
    return a && a.hash && a.salt ? a : null;
  } catch {
    return null;
  }
}
const hasPassword = () => Boolean(readAuth() || process.env.ADMIN_PASSWORD);
function checkPassword(input) {
  const auth = readAuth();
  if (auth) {
    const got = crypto.scryptSync(String(input), Buffer.from(auth.salt, 'hex'), 32);
    return crypto.timingSafeEqual(got, Buffer.from(auth.hash, 'hex'));
  }
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  return crypto.timingSafeEqual(sha(input), sha(real));
}
function setPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(pw), salt, 32);
  fs.writeFileSync(AUTH_FILE, JSON.stringify({ salt: salt.toString('hex'), hash: hash.toString('hex'), changed: new Date().toISOString() }), { mode: 0o600 });
}

// ---------- общие middleware ----------
router.use((req, res, next) => {
  res.locals.admin = Boolean(req.session?.admin);
  res.locals.flash = req.session?.flash || null;
  if (req.session) req.session.flash = null;
  if (req.session && !req.session.csrf) req.session.csrf = crypto.randomBytes(18).toString('hex');
  res.locals.csrf = req.session?.csrf;
  res.set('Cache-Control', 'no-store');
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

router.use(express.urlencoded({ extended: true, limit: '2mb' }));
const files = upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'gallery', maxCount: 10 },
]);

function verifyCsrf(req, res, next) {
  // Доп. защита: если браузер прислал Origin — он должен совпадать с нашим хостом.
  // Основная защита — секретный токен _csrf в форме.
  const origin = req.get('origin');
  if (origin && origin !== 'null') {
    let host = '';
    try { host = new URL(origin).host; } catch { host = ''; }
    const allowed = [req.get('host'), req.get('x-forwarded-host')].filter(Boolean);
    if (!allowed.includes(host)) return res.status(403).send('Запрос отклонён (неверный источник).');
  }
  if (!req.body || req.body._csrf !== req.session.csrf) {
    return res.status(403).send('Сессия устарела — обновите страницу и попробуйте ещё раз.');
  }
  next();
}

const flash = (req, type, text) => {
  req.session.flash = { type, text };
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).render('admin/login', { error: 'Слишком много попыток. Подождите 15 минут.', disabled: false }),
});

// ---------- вход ----------
router.get('/login', (req, res) => {
  if (req.session.admin) return res.redirect('/admin');
  res.render('admin/login', { error: null, disabled: !hasPassword() });
});

router.post('/login', loginLimiter, verifyCsrf, (req, res) => {
  if (!hasPassword()) return res.render('admin/login', { error: null, disabled: true });
  if (!checkPassword(req.body.password || '')) {
    return res.status(401).render('admin/login', { error: 'Неверный пароль', disabled: false });
  }
  req.session.admin = true;
  req.session.csrf = crypto.randomBytes(18).toString('hex');
  res.redirect('/admin');
});

router.post('/logout', verifyCsrf, (req, res) => {
  req.session = null;
  res.redirect('/admin/login');
});

router.use((req, res, next) => {
  if (!req.session.admin) return res.redirect('/admin/login');
  next();
});

// ---------- дашборд ----------
router.get('/', (req, res) => {
  const c = store.get();
  res.render('admin/dashboard', {
    section: 'dashboard',
    counts: {
      services: c.services.length,
      works: c.works.length,
      reviews: c.reviews.length,
      demoReviews: c.reviews.filter((r) => r.demo).length,
      faq: c.faq.length,
    },
  });
});

// ---------- инструкция и смена пароля ----------
router.get('/help', (req, res) => res.render('admin/help', { section: 'help', host: req.get('x-forwarded-host') || req.get('host') }));
router.get('/password', (req, res) => res.render('admin/password', { section: 'password', error: null }));
router.post('/password', verifyCsrf, (req, res) => {
  const { current = '', next: pw = '', repeat = '' } = req.body;
  const fail = (error) => res.status(400).render('admin/password', { section: 'password', error });
  if (!checkPassword(current)) return fail('Текущий пароль введён неверно.');
  if (String(pw).length < 6) return fail('Новый пароль — минимум 6 символов.');
  if (pw !== repeat) return fail('Новые пароли не совпадают.');
  setPassword(pw);
  flash(req, 'ok', 'Пароль изменён. Запишите его в надёжное место.');
  res.redirect('/admin');
});

// ---------- настройки ----------
router.get('/settings', (req, res) => res.render('admin/settings', { section: 'settings' }));

router.post('/settings', verifyCsrf, (req, res) => {
  const b = req.body;
  store.update((c) => {
    const s = c.settings;
    for (const key of ['siteName', 'tagline', 'phone', 'whatsapp', 'telegram', 'max', 'vk', 'email', 'city', 'address', 'addressNote', 'heroEyebrow', 'heroTitle', 'heroSubtitle', 'manifesto', 'seoTitle', 'seoDescription']) {
      if (b[key] !== undefined) s[key] = str(b[key]);
    }
    if (b.metrikaId !== undefined) s.metrikaId = str(b.metrikaId).replace(/\D/g, '');
    if (num(b.lat) !== null) s.lat = num(b.lat);
    if (num(b.lng) !== null) s.lng = num(b.lng);
    // Поля-списки обновляем, только если они пришли в форме (защита от затирания)
    if (b.hours !== undefined) {
      const hours = toArray(b.hours).slice(0, 7);
      s.hours = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day, i) => {
        const h = hours[i] || {};
        const prev = s.hours[i] || { open: '09:00', close: '21:00' };
        return {
          day: s.hours[i]?.day || day,
          open: /^\d{1,2}:\d{2}$/.test(h.open) ? h.open : prev.open,
          close: /^\d{1,2}:\d{2}$/.test(h.close) ? h.close : prev.close,
          off: bool(h.off),
        };
      });
    }
    if (b._lists === '1' || b.stats !== undefined) {
      s.stats = toArray(b.stats)
        .map((x) => ({ value: str(x.value, 12), suffix: str(x.suffix, 10), label: str(x.label, 80) }))
        .filter((x) => x.value || x.label)
        .slice(0, 4);
    }
    if (b._lists === '1' || b.advantages !== undefined) {
      s.advantages = toArray(b.advantages)
        .map((x) => ({ title: str(x.title, 80), text: str(x.text, 300) }))
        .filter((x) => x.title)
        .slice(0, 6);
    }
    if (b.announcementText !== undefined) s.announcement = { enabled: bool(b.announcementEnabled), text: str(b.announcementText, 200) };
  });
  flash(req, 'ok', 'Настройки сохранены');
  res.redirect('/admin/settings');
});

// ---------- универсальный CRUD для коллекций ----------
function collection({ key, prefix, title, withFiles = false, parse, onDelete }) {
  const base = `/${key}`;
  const list = () => store.get()[key];

  router.get(base, (req, res) => res.render(`admin/${key}`, { section: key, items: list(), title }));

  router.get(`${base}/:id`, (req, res, next) => {
    const item = req.params.id === 'new' ? null : list().find((x) => x.id === req.params.id);
    if (req.params.id !== 'new' && !item) return next();
    res.render(`admin/${key}-edit`, { section: key, item, title });
  });

  const handlers = withFiles ? [files, verifyCsrf] : [verifyCsrf];

  router.post(`${base}/:id`, ...handlers, async (req, res, next) => {
    try {
      const isNew = req.params.id === 'new';
      const existing = isNew ? null : list().find((x) => x.id === req.params.id);
      if (!isNew && !existing) return next();
      const data = await parse(req.body, req.files || {}, existing);
      let savedId = existing?.id;
      store.update((c) => {
        if (isNew) {
          savedId = store.newId(prefix);
          c[key].unshift({ id: savedId, ...data });
        } else {
          const idx = c[key].findIndex((x) => x.id === existing.id);
          c[key][idx] = { ...c[key][idx], ...data };
        }
      });
      flash(req, 'ok', isNew ? 'Добавлено' : 'Сохранено');
      res.redirect(req.body._return === 'list' ? `/admin${base}` : `/admin${base}/${savedId}`);
    } catch (err) {
      flash(req, 'error', err.message);
      res.redirect(`/admin${base}/${req.params.id}`);
    }
  });

  router.post(`${base}/:id/delete`, verifyCsrf, (req, res) => {
    const item = list().find((x) => x.id === req.params.id);
    if (item) {
      store.update((c) => {
        c[key] = c[key].filter((x) => x.id !== item.id);
      });
      if (onDelete) onDelete(item);
      flash(req, 'ok', 'Удалено');
    }
    res.redirect(`/admin${base}`);
  });

  router.post(`${base}/:id/move`, verifyCsrf, (req, res) => {
    const dir = req.body.dir === 'up' ? -1 : 1;
    store.update((c) => {
      const arr = c[key];
      const i = arr.findIndex((x) => x.id === req.params.id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    });
    res.redirect(`/admin${base}`);
  });

  router.post(`${base}/:id/toggle`, verifyCsrf, (req, res) => {
    const field = ['active', 'featured'].includes(req.body.field) ? req.body.field : 'active';
    store.update((c) => {
      const item = c[key].find((x) => x.id === req.params.id);
      if (item) item[field] = item[field] === false ? true : !item[field];
    });
    res.redirect(`/admin${base}`);
  });
}

async function imageField(files, field, existing, body) {
  const current = existing?.[field] || '';
  if (bool(body[`${field}_remove`])) {
    removeImage(current);
    return '';
  }
  const file = files[field]?.[0];
  if (!file) return current;
  const saved = await saveImage(file);
  removeImage(current);
  return saved;
}

collection({
  key: 'services',
  prefix: 's',
  title: 'Услуги',
  withFiles: true,
  async parse(b, f, existing) {
    const title = str(b.title, 120);
    if (!title) throw new Error('Укажите название услуги');
    let slug = slugify(b.slug || title) || store.newId('u');
    const clash = store.get().services.find((s) => s.slug === slug && s.id !== existing?.id);
    if (clash) slug = `${slug}-${Date.now().toString(36).slice(-3)}`;
    return {
      title,
      slug,
      short: str(b.short, 300),
      lead: str(b.lead, 600),
      description: str(b.description, 8000),
      duration: str(b.duration, 40),
      features: str(b.features, 2000).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 8),
      active: bool(b.active),
      image: await imageField(f, 'image', existing, b),
      prices: toArray(b.prices)
        .map((p) => ({ name: str(p.name, 160), note: str(p.note, 240), min: num(p.min) || 0, max: num(p.max), unit: str(p.unit, 20), from: bool(p.from) }))
        .filter((p) => p.name),
    };
  },
  onDelete: (item) => removeImage(item.image),
});

const MAX_GALLERY = 8;

collection({
  key: 'works',
  prefix: 'w',
  title: 'Работы',
  withFiles: true,
  async parse(b, f, existing) {
    const image = await imageField(f, 'image', existing, b);
    if (!image) throw new Error('Добавьте главное фото работы');
    // дополнительные фото: удаляем отмеченные, добавляем новые
    const remove = new Set([].concat(b.gallery_remove || []).map(String));
    let gallery = (existing?.gallery || []).filter((src) => {
      if (remove.has(src)) { removeImage(src); return false; }
      return true;
    });
    for (const file of f.gallery || []) {
      if (gallery.length >= MAX_GALLERY) break;
      const saved = await saveImage(file);
      if (saved) gallery.push(saved);
    }
    return {
      title: str(b.title, 120) || 'Работа',
      service: str(b.service, 80),
      car: str(b.car, 80),
      text: str(b.text, 1000),
      duration: str(b.duration, 40),
      price: str(b.price, 40),
      featured: bool(b.featured),
      active: bool(b.active),
      image,
      gallery,
    };
  },
  onDelete: (item) => {
    removeImage(item.image);
    (item.gallery || []).forEach(removeImage);
    if (item.before) removeImage(item.before);
  },
});

collection({
  key: 'reviews',
  prefix: 'r',
  title: 'Отзывы',
  async parse(b) {
    const text = str(b.text, 2000);
    if (!text) throw new Error('Текст отзыва не может быть пустым');
    return {
      name: str(b.name, 60) || 'Клиент',
      car: str(b.car, 80),
      rating: Math.min(5, Math.max(1, Math.round(num(b.rating) || 5))),
      text,
      date: /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : new Date().toISOString().slice(0, 10),
      source: str(b.source, 40),
      url: /^https?:\/\//.test(str(b.url)) ? str(b.url, 500) : '',
      demo: false,
      active: bool(b.active),
    };
  },
});

collection({
  key: 'faq',
  prefix: 'f',
  title: 'Вопросы и ответы',
  async parse(b) {
    const q = str(b.q, 200);
    if (!q) throw new Error('Введите вопрос');
    return { q, a: str(b.a, 2000) };
  },
});

// ---------- резервные копии ----------
router.get('/backups', (req, res) => res.render('admin/backups', { section: 'backups', backups: store.listBackups() }));

router.get('/backups/download', (req, res) => {
  res.set('Content-Disposition', `attachment; filename="atv-content-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json(store.get());
});

router.post('/backups/restore', verifyCsrf, (req, res) => {
  try {
    store.restore(req.body.file);
    flash(req, 'ok', 'Контент восстановлен из копии');
  } catch (err) {
    flash(req, 'error', err.message);
  }
  res.redirect('/admin/backups');
});

module.exports = router;
