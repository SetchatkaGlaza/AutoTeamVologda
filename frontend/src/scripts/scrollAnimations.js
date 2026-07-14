// frontend/src/scripts/scrollAnimations.js

/**
 * Модуль scroll-анимаций (появление блоков при попадании в viewport)
 * Использует IntersectionObserver API для производительности.
 * 
 * Поддерживаемые эффекты (через data-атрибуты):
 * - data-animate="fade-up"    — появление снизу
 * - data-animate="fade-in"    — плавное появление
 * - data-animate="scale-in"   — увеличение
 * - data-animate="slide-left" — появление слева
 * - data-animate="slide-right" — появление справа
 * - data-animate="blur-in"    — появление из размытия
 * 
 * Дополнительные атрибуты:
 * - data-animate-delay="100"  — задержка в мс
 * - data-animate-threshold="0.15" — процент видимости для триггера
 */

export function initScrollAnimations() {
  // Уважение к настройкам пользователя
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  if (prefersReducedMotion) {
    // Если пользователь отключил анимации — просто показываем все элементы
    document.querySelectorAll('[data-animate]').forEach(el => {
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.filter = 'none';
    });
    return;
  }

  // ============================================
  // CSS-классы для анимаций
  // ============================================
  
  // Добавляем стили динамически (чтобы не засорять SCSS)
  const style = document.createElement('style');
  style.textContent = `
    [data-animate] {
      opacity: 0;
      transition: opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                  transform 0.8s cubic-bezier(0.16, 1, 0.3, 1),
                  filter 0.8s cubic-bezier(0.16, 1, 0.3, 1);
    }

    [data-animate="fade-up"] {
      transform: translateY(40px);
    }

    [data-animate="fade-in"] {
      transform: translateY(0);
    }

    [data-animate="scale-in"] {
      transform: scale(0.9);
    }

    [data-animate="slide-left"] {
      transform: translateX(-60px);
    }

    [data-animate="slide-right"] {
      transform: translateX(60px);
    }

    [data-animate="blur-in"] {
      filter: blur(10px);
    }

    [data-animate].is-visible {
      opacity: 1;
      transform: translateY(0) translateX(0) scale(1);
      filter: blur(0);
    }
  `;
  document.head.appendChild(style);

  // ============================================
  // IntersectionObserver
  // ============================================
  
  const elements = document.querySelectorAll('[data-animate]');
  
  if (elements.length === 0) {
    return;
  }

  const observerOptions = {
    root: null, // viewport
    rootMargin: '0px 0px -50px 0px', // Триггер за 50px до конца
    threshold: 0.15, // 15% элемента в viewport
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        
        // Применяем задержку, если указана
        const delay = el.dataset.animateDelay || 0;
        
        setTimeout(() => {
          el.classList.add('is-visible');
        }, parseInt(delay));
        
        // После появления — отключаем наблюдение (экономия ресурсов)
        observer.unobserve(el);
      }
    });
  }, observerOptions);

  // Начинаем наблюдение за всеми элементами
  elements.forEach(el => observer.observe(el));

  // ============================================
  // Stagger-эффект для групп элементов
  // ============================================
  
  // Если несколько элементов имеют одинаковый data-animate-group,
  // они появляются последовательно с задержкой 100ms
  const groups = {};
  elements.forEach(el => {
    const group = el.dataset.animateGroup;
    if (group) {
      if (!groups[group]) {
        groups[group] = [];
      }
      groups[group].push(el);
    }
  });

  Object.values(groups).forEach(groupElements => {
    groupElements.forEach((el, index) => {
      const existingDelay = parseInt(el.dataset.animateDelay || 0);
      el.dataset.animateDelay = existingDelay + (index * 100);
    });
  });
}