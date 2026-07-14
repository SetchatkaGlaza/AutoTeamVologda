// frontend/src/scripts/heroVideo.js

/**
 * Модуль Hero Video
 * Отвечает за:
 * - Ленивую загрузку видео (только когда Hero в viewport)
 * - Отключение видео на мобильных устройствах (экономия трафика)
 * - Fallback на градиент, если видео не загрузилось
 * - Поддержку prefers-reduced-motion
 */

export function initHeroVideo() {
  const video = document.getElementById('heroVideo');
  const hero = document.getElementById('hero');
  
  if (!video || !hero) {
    return;
  }

  // ============================================
  // ПРОВЕРКА УСЛОВИЙ
  // ============================================
  
  // 1. Уважение к prefers-reduced-motion
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReducedMotion) {
    video.remove(); // Удаляем видео полностью
    return;
  }

  // 2. Отключение на мобильных (экономия трафика и батареи)
  const isMobile = window.innerWidth < 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  if (isMobile) {
    video.remove(); // На мобильных используем только градиент
    return;
  }

  // 3. Проверка поддержки видео
  if (!video.canPlayType('video/mp4')) {
    video.remove();
    return;
  }

  // ============================================
  // LAZY LOADING ЧЕРЕЗ INTERSECTION OBSERVER
  // ============================================
  
  const loadVideo = () => {
    const videoSrc = video.dataset.src;
    
    if (!videoSrc) {
      return;
    }

    // Создаём source элемент
    const source = document.createElement('source');
    source.src = videoSrc;
    source.type = 'video/mp4';
    video.appendChild(source);

    // Пытаемся загрузить видео
    video.load();

    // События загрузки
    video.addEventListener('loadeddata', () => {
      // Видео загрузилось — показываем его
      video.classList.add('is-loaded');
      
      // Запускаем воспроизведение (игнорируем ошибки, если браузер заблокировал)
      video.play().catch(err => {
        console.warn('Video autoplay blocked:', err.message);
        // Если autoplay заблокирован — просто показываем poster
        video.classList.add('is-loaded');
      });
    });

    video.addEventListener('error', () => {
      // Ошибка загрузки — видео остаётся скрытым, виден градиент-фон
      console.warn('Failed to load hero video, using fallback gradient');
      video.remove();
    });
  };

  // Наблюдаем за появлением Hero в viewport
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        loadVideo();
        observer.unobserve(hero); // Отключаем наблюдение после загрузки
      }
    });
  }, {
    threshold: 0.1, // Триггер при 10% видимости
  });

  observer.observe(hero);

  // ============================================
  // ОБРАБОТКА RESIZE (включение/отключение видео)
  // ============================================
  
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const currentIsMobile = window.innerWidth < 768;
      const videoExists = document.getElementById('heroVideo');
      
      // Если перешли на мобильный — удаляем видео
      if (currentIsMobile && videoExists) {
        videoExists.remove();
      }
      // Если перешли на десктоп — видео уже удалено, используем градиент
      // (перезагрузка видео при resize может быть агрессивной)
    }, 250);
  });
}