import { $, $$, lockScroll } from './core.js';

export function initLightbox() {
  const lb = $('[data-lb]');
  if (!lb) return;
  const img = $('[data-lb-img]', lb);
  let items = [];
  let index = 0;
  let lastFocus = null;

  const show = (i) => {
    index = (i + items.length) % items.length;
    const d = items[index].dataset;
    img.src = d.src;
    img.alt = d.title || '';
    $('[data-lb-title]', lb).textContent = d.title || '';
    $('[data-lb-meta]', lb).textContent = d.meta || '';
    $('[data-lb-text]', lb).textContent = d.text || '';
    $('[data-lb-count]', lb).textContent = items.length > 1 ? `${index + 1} / ${items.length} ·` : '';
    $$('[data-lb-prev], [data-lb-next]', lb).forEach((b) => { b.hidden = items.length < 2; });
  };

  const open = (btn) => {
    const group = btn.closest('[data-lightbox-group]') || document;
    items = $$('[data-lightbox]', group).filter((b) => !b.closest('.is-hidden'));
    lastFocus = btn;
    show(items.indexOf(btn));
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
  // свайп на телефоне
  let sx = null;
  img.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  img.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    sx = null;
  });
}
