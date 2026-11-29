const express = require('express');
const store = require('../store');

const router = express.Router();

const activeServices = () => store.get().services.filter((s) => s.active !== false);
const activeWorks = () => store.get().works.filter((w) => w.active !== false);
const activeReviews = () => store.get().reviews.filter((r) => r.active !== false);

router.get('/', (req, res) => {
  const works = activeWorks();
  res.render('pages/home', {
    page: 'home',
    services: activeServices(),
    featured: works.filter((w) => w.featured).slice(0, 6),
    beforeAfter: works.filter((w) => w.before),
    reviews: activeReviews(),
  });
});

router.get('/uslugi', (req, res) => {
  res.render('pages/services', {
    page: 'services',
    title: 'Услуги и цены',
    description: 'Цены на покраску, сварку, полировку и ремонт бамперов в Вологде. Окончательная стоимость — после бесплатного осмотра.',
    services: activeServices(),
  });
});

router.get('/uslugi/:slug', (req, res, next) => {
  const services = activeServices();
  const service = services.find((s) => s.slug === req.params.slug);
  if (!service) return next();
  res.render('pages/service', {
    page: 'service',
    title: service.title,
    description: `${service.title} в Вологде — ${service.short}`,
    service,
    others: services.filter((s) => s.id !== service.id),
    works: activeWorks().filter((w) => w.service === service.slug),
  });
});

router.get('/raboty', (req, res) => {
  res.render('pages/works', {
    page: 'works',
    title: 'Наши работы',
    description: 'Фото работ кузовного ателье ATV: покраска, сварка, полировка, ремонт бамперов. До и после.',
    works: activeWorks(),
    services: activeServices(),
  });
});

router.get('/kontakty', (req, res) => {
  res.render('pages/contacts', {
    page: 'contacts',
    title: 'Контакты',
    description: 'Адрес, телефон и режим работы кузовного ателье ATV в Вологде. Как добраться.',
  });
});

router.get('/politika', (req, res) => {
  res.render('pages/privacy', {
    page: 'privacy',
    title: 'Политика конфиденциальности',
    description: 'Сайт не собирает персональные данные посетителей.',
  });
});

router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nDisallow: /admin\n\nSitemap: ${res.locals.siteUrl}/sitemap.xml\n`);
});

router.get('/sitemap.xml', (req, res) => {
  const base = res.locals.siteUrl;
  const urls = ['/', '/uslugi', '/raboty', '/kontakty', ...activeServices().map((s) => `/uslugi/${s.slug}`), '/politika'];
  const body = urls
    .map((u) => `<url><loc>${base}${u}</loc><changefreq>weekly</changefreq><priority>${u === '/' ? '1.0' : '0.8'}</priority></url>`)
    .join('');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
});

module.exports = router;
