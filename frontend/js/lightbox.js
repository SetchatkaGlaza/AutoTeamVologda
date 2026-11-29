import { $, $$, gsap, lockScroll } from './core.js';
import { initBA } from './baSlider.js';

export function initLightbox() {
  const lb = $('[data-lb]');
  if (!lb) return;
  const stage = $('[data-lb-stage]', lb);
  let items = [];
  let index = 0;
  let lastFocus = null;

  const esc = (s) => String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  const show = (i) => {
    index = (i + items.length) % items.length;
    const d = items[index].dataset;
    if (d.before) {
      stage.innerHTML = `<div class="ba-slider" style="--pos:50%"><div class="ba-slider__after"><img src="${esc(d.src)}" alt="${esc(d.title)} — после"></div><div class="ba-slider__before"><img src="${esc(d.before)}" alt="${esc(d.title)} — до"></div><span class="ba-slider__tag ba-slider__tag--before">До</span><span class="ba-slider__tag ba-slider__tag--after">После</span><div class="ba-slider__handle"><span><svg style="transform:scaleX(-1)"><use href="#i-chevron"/></svg><svg><use href="#i-chevron"/></svg></span></div><input class="ba-slider__range" type="range" min="0" max="100" value="50" aria-label="Сравнение до и после"></div>`;
      initBA($('.ba-slider', stage), { hint: false });
    } else {
      stage.innerHTML = `<img src="${esc(d.src)}" alt="${esc(d.title)}">`;
    }
    $('[data-lb-title]', lb).textContent = d.title || '';
    $('[data-lb-meta]', lb).textContent = d.meta || '';
    $('[data-lb-text]', lb).textContent = d.text || '';
    $('[data-lb-count]', lb).textContent = `${String(index + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
    $$('[data-lb-prev], [data-lb-next]', lb).forEach((b) => { b.hidden = items.length < 2; });
  };

  const open = (btn) => {
    const group = btn.closest('[data-lightbox-group]') || document;
    items = $$('[data-lightbox]', group).filter((b) => !b.closest('.is-hidden'));
    lastFocus = btn;
    show(items.indexOf(btn));
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    lockScroll(true);
    $('.lightbox__close', lb).focus({ preventScroll: true });
  };
  const close = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    lockScroll(false);
    setTimeout(() => { stage.innerHTML = ''; }, 400);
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
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
  // свайп на телефоне (кроме сравнения до/после)
  let sx = null;
  stage.addEventListener('touchstart', (e) => { if (!e.target.closest('.ba-slider')) sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    sx = null;
  });
  void gsap;
}
