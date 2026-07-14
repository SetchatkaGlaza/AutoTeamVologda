// frontend/src/scripts/header.js

/**
 * Модуль Header
 * Отвечает ТОЛЬКО за:
 * - Эффект матового стекла при скролле (добавление класса .is-scrolled)
 * 
 * Логика мобильного меню вынесена в mobileMenu.js
 */

export function initHeader() {
  const header = document.getElementById('header');
  
  if (!header) {
    return;
  }

  // ============================================
  // Эффект стекла при скролле
  // ============================================
  
  const handleScroll = () => {
    if (window.scrollY > 50) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  };

  // Используем requestAnimationFrame для оптимизации
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        handleScroll();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true }); // passive: true для лучшей производительности

  // Проверка начального состояния (если страница перезагружена ниже 50px)
  handleScroll();
}