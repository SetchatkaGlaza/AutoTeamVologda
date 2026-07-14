// frontend/src/scripts/header.js

export function initHeader() {
  const header = document.getElementById('header');
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuOverlay = document.getElementById('menuOverlay');
  const body = document.body;

  // ============================================
  // 1. Эффект стекла при скролле
  // ============================================
  const handleScroll = () => {
    if (window.scrollY > 50) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  };

  // Используем throttle для оптимизации производительности скролла
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        handleScroll();
        ticking = false;
      });
      ticking = true;
    }
  });

  // ============================================
  // 2. Управление мобильным меню
  // ============================================
  const toggleMenu = () => {
    const isOpen = mobileMenu.classList.contains('is-open');
    
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  };

  const openMenu = () => {
    mobileMenu.classList.add('is-open');
    menuOverlay.classList.add('is-open');
    burgerBtn.classList.add('is-active');
    burgerBtn.setAttribute('aria-expanded', 'true');
    
    // Блокировка скролла страницы
    body.style.overflow = 'hidden';
  };

  const closeMenu = () => {
    mobileMenu.classList.remove('is-open');
    menuOverlay.classList.remove('is-open');
    burgerBtn.classList.remove('is-active');
    burgerBtn.setAttribute('aria-expanded', 'false');
    
    // Разблокировка скролла
    body.style.overflow = '';
  };

  // События
  if (burgerBtn) {
    burgerBtn.addEventListener('click', toggleMenu);
  }
  
  if (menuOverlay) {
    menuOverlay.addEventListener('click', closeMenu);
  }

  // Закрытие меню при клике на ссылку
  const mobileLinks = document.querySelectorAll('.header__mobile-menu-link, .header__mobile-menu-cta');
  mobileLinks.forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Закрытие меню по клавише Escape
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
      closeMenu();
    }
  });

  // Проверка начального состояния скролла (если страница перезагружена ниже 50px)
  handleScroll();
}