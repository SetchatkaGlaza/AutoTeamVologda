const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieSession = require('cookie-session');

const store = require('./store');
const helpers = require('./helpers');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const ROOT = path.join(__dirname, '..');
const isProd = process.env.NODE_ENV === 'production';

function sessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const file = path.join(store.DATA_DIR, '.session-secret');
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(file, 'utf8').trim();
}

// Версия ассетов для сброса кеша браузера после пересборки
function assetVersion() {
  try {
    return Math.round(fs.statSync(path.join(ROOT, 'public', 'dist', 'main.js')).mtimeMs).toString(36);
  } catch {
    return 'dev';
  }
}

// Открыт ли сайт у посетителя по HTTPS. Учитываем прокси (X-Forwarded-Proto) и подсказки самого браузера:
// заголовки Sec-Fetch-* браузеры шлют только на HTTPS-страницах (и на localhost).
function isHttps(req) {
  if (req.secure || req.protocol === 'https') return true;
  if (/^https:/i.test(req.get('origin') || req.get('referer') || '')) return true;
  const local = ['localhost', '127.0.0.1', '::1'].includes(req.hostname);
  return Boolean(req.get('sec-fetch-site')) && !local;
}

function createApp() {
  const app = express();
  store.load();

  app.set('view engine', 'ejs');
  app.set('views', path.join(ROOT, 'views'));
  app.set('trust proxy', process.env.TRUST_PROXY === 'false' ? false : 1);
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.locals.nonce = crypto.randomBytes(16).toString('base64');
    next();
  });

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'", (req, res) => `'nonce-${res.locals.nonce}'`, 'https://mc.yandex.ru', 'https://yastatic.net'],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'blob:', 'https://mc.yandex.ru', 'https://*.yandex.ru'],
          'connect-src': ["'self'", 'https://mc.yandex.ru', 'wss://mc.yandex.ru'],
          'frame-src': ["'self'", 'https://yandex.ru', 'https://*.yandex.ru', 'https://yandex.com'],
          'font-src': ["'self'", 'data:'],
          'media-src': ["'self'"],
          'frame-ancestors': process.env.FRAME_ANCESTORS ? process.env.FRAME_ANCESTORS.split(' ') : isProd ? ["'self'"] : ['*'],
          'upgrade-insecure-requests': isProd ? [] : null,
        },
      },
      frameguard: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-site' },
    })
  );
  app.use(compression());

  // Проверка «сайт жив» для хостинга и мониторинга
  app.get('/healthz', (req, res) => res.set('Cache-Control', 'no-store').type('text').send('ok'));

  const staticOpts = { maxAge: isProd ? '30d' : 0, etag: true };
  app.use('/dist', express.static(path.join(ROOT, 'public', 'dist'), staticOpts));
  app.use('/uploads', express.static(store.UPLOAD_DIR, staticOpts));
  app.use(express.static(path.join(ROOT, 'public'), { ...staticOpts, maxAge: isProd ? '7d' : 0 }));

  // Технический cookie сессии нужен ТОЛЬКО для входа в админку.
  // Параметры cookie подбираются под каждый запрос автоматически — ничего настраивать не нужно:
  //  • обычная вкладка: SameSite=Lax (+ Secure, если сайт открыт по HTTPS);
  //  • сайт открыт внутри другого сайта (iframe, превью): SameSite=None; Secure; Partitioned —
  //    иначе браузер молча не сохраняет вход.
  const session = cookieSession({
    name: 'atv_admin',
    secret: sessionSecret(),
    maxAge: 1000 * 60 * 60 * 24 * 60, // владелец остаётся в админке 60 дней (удобно с телефона)
    httpOnly: true,
    sameSite: 'lax',
  });
  app.use('/admin', (req, res, next) => {
    const https = isHttps(req);
    // Браузер на HTTPS-странице, а прокси не сообщил протокол — подсказываем это библиотеке cookie
    if (https && req.protocol !== 'https') Object.defineProperty(req, 'protocol', { value: 'https', configurable: true });
    session(req, res, () => {
      const framed = https && req.get('sec-fetch-dest') === 'iframe';
      const forceInsecure = process.env.COOKIE_SECURE === 'false';
      Object.assign(req.sessionOptions, {
        secure: https && !forceInsecure,
        sameSite: framed && !forceInsecure ? 'none' : 'lax',
        partitioned: framed && !forceInsecure,
      });
      next();
    });
  });

  const version = assetVersion();
  app.use((req, res, next) => {
    const content = store.get();
    const s = content.settings;
    res.locals.h = helpers;
    res.locals.content = content;
    res.locals.s = s;
    res.locals.v = isProd ? version : assetVersion();
    res.locals.path = req.path;
    res.locals.tel = helpers.telHref(s.phone);
    res.locals.messengers = helpers.messengers(s);
    res.locals.status = helpers.openStatus(s.hours);
    res.locals.siteUrl = (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    next();
  });

  app.use('/admin', adminRoutes);
  app.use('/', publicRoutes);

  app.use((req, res) => {
    res.status(404).render('pages/404', { title: 'Страница не найдена', page: '404' });
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    const status = err.status || 500;
    if (req.path.startsWith('/admin') && req.session?.admin) {
      return res.status(status).send(`<pre style="font:14px monospace;padding:24px">Ошибка: ${helpers.escapeAttr(err.message)}\n\n<a href="javascript:history.back()">← Назад</a></pre>`);
    }
    res.status(status).render('pages/404', { title: 'Что-то пошло не так', page: '404', error: true });
  });

  return app;
}

module.exports = { createApp };
