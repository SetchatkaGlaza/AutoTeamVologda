// frontend/src/scripts/mobileMenu.js

/**
 * Модуль мобильного меню (Drawer)
 * Отвечает за:
 * - Открытие/закрытие меню по клику на бургер
 * - Закрытие по клику на оверлей
 * - Закрытие по клавише Escape
 * - Блокировку скролла body при открытом меню
 * - Закрытие при клике на ссылку внутри меню
 */

export function initMobileMenu() {
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuOverlay = document.getElementById('menuOverlay');
  const body = document.body;

  // Проверка, что все элементы существуют (защита от ошибок на страницах без меню)
  if (!burgerBtn || !mobileMenu || !menuOverlay) {
    return;
  }

  // ============================================
  // Функции управления меню
  // ============================================
  
  const openMenu = () => {
    mobileMenu.classList.add('is-open');
    menuOverlay.classList.add('is-open');
    burgerBtn.classList.add('is-active');
    burgerBtn.setAttribute('aria-expanded', 'true');
    body.style.overflow = 'hidden'; // Блокировка скролла
    
    // Уважение к prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mobileMenu.style.transition = 'none';
      menuOverlay.style.transition = 'none';
    }
  };

  const closeMenu = () => {
    mobileMenu.classList.remove('is-open');
    menuOverlay.classList.remove('is-open');
    burgerBtn.classList.remove('is-active');
    burgerBtn.setAttribute('aria-expanded', 'false');
    body.style.overflow = ''; // Разблокировка скролла
  };

  const toggleMenu = () => {
    const isOpen = mobileMenu.classList.contains('is-open');
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  };

  // ============================================
  // События
  // ============================================
  
  // Клик по бургеру
  burgerBtn.addEventListener('click', toggleMenu);

  // Клик по оверлею
  menuOverlay.addEventListener('click', closeMenu);

  // Закрытие при клике на ссылку внутри меню
  const mobileLinks = mobileMenu.querySelectorAll('a');
  mobileLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Закрытие по клавише Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
      closeMenu();
    }
  });

  // Закрытие меню при изменении размера окна (если перешли на десктоп)
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (window.innerWidth >= 768 && mobileMenu.classList.contains('is-open')) {
        closeMenu();
      }
    }, 150);
  });
}