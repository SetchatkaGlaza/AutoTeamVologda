import { $, $$, lockScroll } from './core.js';

export function initHeader() {
  const header = $('[data-header]');
  let lastY = window.scrollY;
  let ticking = false;

  // Один обработчик, не чаще одного раза за кадр
  const update = () => {
    const y = window.scrollY;
    const menuOpen = document.body.classList.contains('menu-open');
    header?.classList.toggle('is-scrolled', y > 10);
    if (y > lastY + 4 && y > 500 && !menuOpen) header?.classList.add('is-hidden');
    else if (y < lastY - 4 || y < 500) header?.classList.remove('is-hidden');
    document.body.classList.toggle('show-dock', y > 400);
    lastY = y;
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();

  // Мобильное меню
  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  const setMenu = (open) => {
    if (open && header) menu?.style.setProperty('--menu-top', `${Math.max(0, header.getBoundingClientRect().bottom)}px`);
    document.body.classList.toggle('menu-open', open);
    burger?.setAttribute('aria-expanded', String(open));
    burger?.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    menu?.setAttribute('aria-hidden', String(!open));
    lockScroll(open);
  };
  burger?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('a', menu || document.createElement('div')).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
  });
}
