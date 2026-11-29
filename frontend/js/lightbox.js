import { $, $$, lockScroll } from './core.js';

// Галерея работы: несколько фото одного примера, миниатюры, стрелки, свайп и клавиатура
export function initLightbox() {
  const lb = $('[data-lb]');
  if (!lb) return;
  const img = $('[data-lb-img]', lb);
  const thumbs = $('[data-lb-thumbs]', lb);
  const small = (src) => src.replace(/\.webp$/, '-sm.webp');
  let images = [];
  let index = 0;
  let lastFocus = null;

  const show = (i) => {
    index = (i + images.length) % images.length;
    img.classList.add('is-loading');
    const next = new Image();
    next.onload = next.onerror = () => {
      img.src = images[index];
      img.classList.remove('is-loading');
    };
    next.src = images[index];
    $('[data-lb-count]', lb).textContent = images.length > 1 ? `${index + 1} / ${images.length}` : '';
    $$('button', thumbs).forEach((b, k) => b.classList.toggle('is-active', k === index));
    $$('[data-lb-prev], [data-lb-next]', lb).forEach((b) => { b.hidden = images.length < 2; });
  };

  const open = (btn) => {
    const d = btn.dataset;
    try { images = JSON.parse(d.images || '[]'); } catch { images = []; }
    if (!images.length) return;
    lastFocus = btn;
    img.alt = d.title || '';
    $('[data-lb-title]', lb).textContent = d.title || '';
    $('[data-lb-meta]', lb).textContent = d.meta || '';
    $('[data-lb-text]', lb).textContent = d.text || '';
    $('[data-lb-facts]', lb).textContent = d.facts || '';
    thumbs.innerHTML = images.length > 1
      ? images.map((src, k) => `<button type="button" aria-label="Фото ${k + 1}"><img src="${small(src)}" alt="" loading="lazy" data-full="${src}"></button>`).join('')
      : '';
    // Нет уменьшенной копии (фото загружено старым способом) — берём полное. Без inline-обработчиков: их блокирует CSP.
    $$('img', thumbs).forEach((t) => t.addEventListener('error', () => { if (t.src !== new URL(t.dataset.full, location.href).href) t.src = t.dataset.full; }, { once: true }));
    $$('button', thumbs).forEach((b, k) => b.addEventListener('click', () => show(k)));
    show(0);
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('is-open'));
    lockScroll(true);
    $('.lightbox__close', lb).focus({ preventScroll: true });
  };

  const close = () => {
    lb.classList.remove('is-open');
    lockScroll(false);
    setTimeout(() => { lb.hidden = true; img.removeAttribute('src'); }, 250);
    lastFocus?.focus({ preventScroll: true });
  };

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lightbox]');
    if (btn) { e.preventDefault(); open(btn); }
  });
  $$('[data-lb-close]', lb).forEach((b) => b.addEventListener('click', close));
  $('[data-lb-prev]', lb).addEventListener('click', () => show(index - 1));
  $('[data-lb-next]', lb).addEventListener('click', () => show(index + 1));
  document.addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  let sx = null;
  img.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  img.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50 && images.length > 1) show(index + (dx < 0 ? 1 : -1));
    sx = null;
  });
}
