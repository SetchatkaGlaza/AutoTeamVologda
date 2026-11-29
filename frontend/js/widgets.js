import { $, $$, gsap, Flip, ScrollTrigger, reduced, toast } from './core.js';

// ---------- Отзывы: перетаскивание мышью + кнопки + прогресс ----------
export function initReviews() {
  const slider = $('[data-reviews]');
  if (!slider) return;
  const bar = $('[data-reviews-bar]');
  const prev = $('[data-reviews-prev]');
  const next = $('[data-reviews-next]');
  const card = () => slider.querySelector('.rcard');
  const step = () => (card()?.offsetWidth || 400) + 18;

  const update = () => {
    const max = slider.scrollWidth - slider.clientWidth;
    const ratio = slider.clientWidth / slider.scrollWidth;
    const p = max > 0 ? slider.scrollLeft / max : 0;
    if (bar) {
      bar.style.width = `${Math.max(ratio * 100, 12)}%`;
      bar.style.transform = `translateX(${p * (100 / Math.max(ratio, 0.12) - 100)}%)`;
    }
    if (prev) prev.disabled = slider.scrollLeft < 5;
    if (next) next.disabled = slider.scrollLeft > max - 5;
  };
  slider.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
  prev?.addEventListener('click', () => slider.scrollBy({ left: -step(), behavior: 'smooth' }));
  next?.addEventListener('click', () => slider.scrollBy({ left: step(), behavior: 'smooth' }));

  let down = false;
  let sx = 0;
  let sl = 0;
  let moved = false;
  slider.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = false; sx = e.clientX; sl = slider.scrollLeft;
  });
  window.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 4 && !moved) { moved = true; slider.classList.add('is-dragging'); }
    if (moved) slider.scrollLeft = sl - dx;
  });
  window.addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    if (moved) {
      slider.classList.remove('is-dragging');
      // докатываем до ближайшей карточки
      const s = step();
      slider.scrollTo({ left: Math.round(slider.scrollLeft / s) * s, behavior: 'smooth' });
    }
  });
}

// ---------- FAQ: плавное раскрытие ----------
export function initAccordion() {
  $$('[data-acc]').forEach((d) => {
    const summary = d.querySelector('summary');
    const body = d.querySelector('.acc__body');
    if (d.open) d.classList.add('is-open');
    summary.addEventListener('click', (e) => {
      e.preventDefault();
      if (d.classList.contains('is-open')) {
        d.classList.remove('is-open');
        const done = () => { if (!d.classList.contains('is-open')) d.open = false; };
        if (reduced) done(); else body.addEventListener('transitionend', done, { once: true });
      } else {
        d.open = true;
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
      }
      setTimeout(() => ScrollTrigger.refresh(), 550);
    });
  });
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

// ---------- Фильтр работ с FLIP-анимацией ----------
export function initFilters() {
  const bar = $('[data-filters]');
  const grid = $('[data-works-grid]');
  if (!bar || !grid) return;
  const btns = $$('[data-filter]', bar);
  const ink = $('.filters__ink', bar);
  const cards = $$('[data-work]', grid);
  const moveInk = (b) => {
    if (!ink || !b) return;
    ink.style.width = `${b.offsetWidth}px`;
    ink.style.height = `${b.offsetHeight}px`;
    ink.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
  };
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((x) => x.classList.toggle('is-active', x === b));
    moveInk(b);
    const f = b.dataset.filter;
    const state = Flip.getState(cards);
    cards.forEach((c) => c.classList.toggle('is-hidden', f !== 'all' && c.dataset.service !== f));
    Flip.from(state, {
      duration: reduced ? 0 : 0.7,
      ease: 'power3.inOut',
      scale: true,
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.6 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.85, duration: 0.4 }),
      onComplete: () => ScrollTrigger.refresh(),
    });
  }));
  const place = () => moveInk(btns.find((b) => b.classList.contains('is-active')));
  place();
  window.addEventListener('resize', place);
  document.fonts?.ready.then(place);
}

// ---------- «Перекатывающийся» номер телефона ----------
export function initRoll() {
  $$('[data-roll]').forEach((el) => {
    const text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.innerHTML = Array.from(text)
      .map((ch, i) => {
        const c = ch === ' ' ? '&nbsp;' : ch;
        return `<span class="roll" aria-hidden="true"><span style="transition-delay:${i * 18}ms"><span>${c}</span><span>${c}</span></span></span>`;
      })
      .join('');
  });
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
