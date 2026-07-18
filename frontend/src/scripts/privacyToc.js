// frontend/src/scripts/privacyToc.js

/**
 * Модуль Table of Contents для страницы политики конфиденциальности
 * 
 * Реализует:
 * - Плавный скролл к разделам при клике на TOC
 * - Автоматическую подсветку активного раздела в TOC при прокрутке
 * - Учет высоты sticky-header при скролле
 * - Обновление URL через History API
 */

export class PrivacyToc {
  constructor() {
    this.tocLinks = document.querySelectorAll('.privacy-toc__link');
    this.sections = document.querySelectorAll('.privacy-section');
    this.header = document.getElementById('header');
    
    if (!this.tocLinks.length || !this.sections.length) return;
    
    this.activeLink = null;
    this.observer = null;
    
    this.init();
  }

  init() {
    // Smooth scroll при клике на TOC
    this.tocLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href').substring(1);
        this.smoothScrollTo(targetId);
        
        // Обновляем URL
        window.history.pushState(null, '', `#${targetId}`);
      });
    });
    
    // IntersectionObserver для подсветки активного раздела
    this.initIntersectionObserver();
    
    // Обработка начального URL (если пользователь пришел по якорю)
    this.handleInitialHash();
  }

  // ============================================
  // SMOOTH SCROLL
  // ============================================
  
  smoothScrollTo(targetId) {
    const targetElement = document.getElementById(targetId);
    if (!targetElement) return;
    
    // Рассчитываем offset с учетом высоты sticky-header
    const headerHeight = this.header ? this.header.offsetHeight : 0;
    const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset;
    const offsetPosition = targetPosition - headerHeight - 40; // 40px дополнительный отступ
    
    // Проверяем поддержку prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    
    window.scrollTo({
      top: offsetPosition,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    
    // Устанавливаем активный класс вручную (для мгновенного отклика)
    this.setActiveLink(targetId);
  }

  // ============================================
  // INTERSECTION OBSERVER (Подсветка активного раздела)
  // ============================================
  
  initIntersectionObserver() {
    const headerHeight = this.header ? this.header.offsetHeight : 0;
    
    const observerOptions = {
      root: null,
      rootMargin: `-${headerHeight + 50}px 0px -50% 0px`, // Верхняя граница с учетом header
      threshold: 0,
    };
    
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const sectionId = entry.target.id;
          this.setActiveLink(sectionId);
        }
      });
    }, observerOptions);
    
    // Начинаем наблюдение за всеми секциями
    this.sections.forEach(section => {
      this.observer.observe(section);
    });
  }

  setActiveLink(sectionId) {
    // Убираем активный класс со всех ссылок
    this.tocLinks.forEach(link => {
      link.classList.remove('is-active');
    });
    
    // Находим соответствующую ссылку
    const activeLink = document.querySelector(`.privacy-toc__link[data-section="${sectionId}"]`);
    if (activeLink) {
      activeLink.classList.add('is-active');
      this.activeLink = activeLink;
      
      // Прокручиваем TOC, чтобы активный элемент был виден (если TOC имеет overflow)
      this.scrollTocToActive(activeLink);
    }
  }

  scrollTocToActive(activeLink) {
    const tocSticky = document.querySelector('.privacy-toc__sticky');
    if (!tocSticky) return;
    
    const stickyRect = tocSticky.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    
    // Проверяем, виден ли активный элемент в viewport TOC
    if (linkRect.top < stickyRect.top || linkRect.bottom > stickyRect.bottom) {
      activeLink.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }

  // ============================================
  // ОБРАБОТКА НАЧАЛЬНОГО URL
  // ============================================
  
  handleInitialHash() {
    const hash = window.location.hash.substring(1);
    if (hash) {
      // Небольшая задержка, чтобы страница успела загрузиться
      setTimeout(() => {
        this.smoothScrollTo(hash);
      }, 100);
    } else {
      // Если якоря нет, подсвечиваем первый раздел
      if (this.sections.length > 0) {
        this.setActiveLink(this.sections[0].id);
      }
    }
  }
}

// Функция инициализации
export function initPrivacyToc() {
  new PrivacyToc();
}