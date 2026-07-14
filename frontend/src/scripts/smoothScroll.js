// frontend/src/scripts/smoothScroll.js

/**
 * Модуль плавного скролла к якорям
 * Перехватывает клики по ссылкам вида <a href="#section"> и делает плавный скролл.
 * 
 * Особенности:
 * - Учитывает высоту sticky-header (чтобы контент не прятался под шапкой)
 * - Поддержка prefers-reduced-motion
 * - Обновляет URL через History API (без перезагрузки)
 */

export function initSmoothScroll() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  // Находим все якорные ссылки на странице
  const anchorLinks = document.querySelectorAll('a[href^="#"]');
  
  if (anchorLinks.length === 0) {
    return;
  }

  anchorLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      
      // Пропускаем пустые якоря (#) и якоря без цели
      if (!href || href === '#' || href.length < 2) {
        return;
      }

      const targetId = href.substring(1);
      const targetElement = document.getElementById(targetId);
      
      if (!targetElement) {
        return;
      }

      e.preventDefault();

      // Рассчитываем offset с учетом высоты sticky-header
      const header = document.getElementById('header');
      const headerHeight = header ? header.offsetHeight : 0;
      const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset;
      const offsetPosition = targetPosition - headerHeight - 20; // 20px дополнительный отступ

      // Выполняем скролл
      window.scrollTo({
        top: offsetPosition,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });

      // Обновляем URL через History API (чтобы можно было поделиться ссылкой)
      if (history.pushState) {
        history.pushState(null, null, href);
      }
    });
  });
}