// Общие утилиты. Никаких тяжёлых библиотек: нативный скролл, CSS-переходы и IntersectionObserver.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function lockScroll(lock) {
  document.documentElement.classList.toggle('is-locked', lock);
}

let toastTimer;
export function toast(text) {
  const el = $('[data-toast]');
  if (!el) return;
  el.textContent = text;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3200);
}
