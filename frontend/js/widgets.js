import { $, $$, toast } from './core.js';

// ---------- Отзывы: нативная горизонтальная прокрутка со snap + кнопки ----------
export function initReviews() {
  const slider = $('[data-reviews]');
  if (!slider) return;
  const prev = $('[data-reviews-prev]');
  const next = $('[data-reviews-next]');
  const step = () => (slider.querySelector('.rcard')?.offsetWidth || 360) + 16;
  let ticking = false;
  const update = () => {
    const max = slider.scrollWidth - slider.clientWidth;
    if (prev) prev.disabled = slider.scrollLeft < 5;
    if (next) next.disabled = slider.scrollLeft > max - 5;
    ticking = false;
  };
  slider.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
  prev?.addEventListener('click', () => slider.scrollBy({ left: -step(), behavior: 'smooth' }));
  next?.addEventListener('click', () => slider.scrollBy({ left: step(), behavior: 'smooth' }));
}

// ---------- Карта по клику (до клика — никаких запросов к Яндексу) ----------
export function initMap() {
  $$('[data-map]').forEach((map) => {
    const btn = $('[data-map-load]', map);
    btn?.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = map.dataset.src;
      iframe.title = 'Карта: как к нам проехать';
      iframe.loading = 'lazy';
      iframe.allowFullscreen = true;
      iframe.addEventListener('load', () => map.classList.add('is-loaded'));
      map.appendChild(iframe);
      btn.querySelector('.btn__label').textContent = 'Загружаем карту…';
    });
  });
}

// ---------- Фильтр работ: простое мягкое переключение ----------
export function initFilters() {
  const bar = $('[data-filters]');
  const grid = $('[data-works-grid]');
  if (!bar || !grid) return;
  const btns = $$('[data-filter]', bar);
  const cards = $$('[data-work]', grid);
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((x) => x.classList.toggle('is-active', x === b));
    const f = b.dataset.filter;
    grid.classList.add('is-switching');
    setTimeout(() => {
      cards.forEach((c) => {
        c.classList.toggle('is-hidden', f !== 'all' && c.dataset.service !== f);
        c.classList.add('is-in');
      });
      grid.classList.remove('is-switching');
    }, 160);
  }));
}

// ---------- Сегодняшний день в расписании ----------
export function initToday() {
  const list = $$('.hours li');
  if (!list.length) return;
  const wd = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Moscow', weekday: 'short' }).format(new Date());
  const idx = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[wd];
  list.forEach((li) => li.classList.toggle('is-today', Number(li.dataset.day) === idx));
}

// ---------- Яндекс.Метрика — только с согласия ----------
export function initConsent() {
  const box = $('[data-consent]');
  if (!box) return;
  const id = box.dataset.metrika;
  const KEY = 'atv-consent';
  const load = () => {
    if (window.ym) return;
    /* eslint-disable */
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.appendChild(s);
    window.ym(Number(id), 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true });
  };
  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) { /* noop */ }
  if (choice === 'yes') load();
  else if (!choice) box.hidden = false;
  $('[data-consent-yes]', box)?.addEventListener('click', () => { try { localStorage.setItem(KEY, 'yes'); } catch (e) {} box.hidden = true; load(); });
  $('[data-consent-no]', box)?.addEventListener('click', () => { try { localStorage.setItem(KEY, 'no'); } catch (e) {} box.hidden = true; });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-call]') && window.ym) window.ym(Number(id), 'reachGoal', 'call');
  });
}

// ---------- На десктопе tel: может не открыться — подсказываем номер ----------
export function initCallHint() {
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  if (isMobile) return;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="tel:"]');
    if (!a) return;
    const num = a.getAttribute('href').replace('tel:', '');
    toast(`Наш номер: ${num.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, '+7 ($1) $2-$3-$4')} — звоните!`);
  });
}
