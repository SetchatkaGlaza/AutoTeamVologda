// frontend/src/scripts/beforeAfterSlider.js

/**
 * Модуль Before/After Slider
 * 
 * Реализует:
 * - Drag-and-drop ползунка (mouse events)
 * - Touch-события для мобильных устройств
 * - Переключение между слайдами (стрелки, точки)
 * - requestAnimationFrame для плавности
 * - Клавиатурная навигация (стрелки ← →)
 */

export class BeforeAfterSlider {
  constructor() {
    this.currentSlide = 0;
    this.totalSlides = 0;
    this.isDragging = false;
    this.startX = 0;
    this.currentPosition = 50; // Начальная позиция ползунка (50%)
    this.animationFrame = null;
    
    this.init();
  }

  init() {
    this.cacheDom();
    this.calculateTotalSlides();
    this.bindEvents();
    this.updateSlider();
  }

  cacheDom() {
    this.slider = document.getElementById('beforeAfterSlider');
    this.track = document.getElementById('sliderTrack');
    this.slides = this.track ? this.track.querySelectorAll('.before-after-slider__slide') : [];
    this.prevBtn = document.getElementById('prevSlide');
    this.nextBtn = document.getElementById('nextSlide');
    this.dots = document.querySelectorAll('.before-after-slider__dot');
    this.currentSlideEl = document.getElementById('currentSlide');
    this.totalSlidesEl = document.getElementById('totalSlides');
  }

  calculateTotalSlides() {
    this.totalSlides = this.slides.length;
    if (this.totalSlidesEl) {
      this.totalSlidesEl.textContent = this.totalSlides.toString().padStart(2, '0');
    }
  }

  bindEvents() {
    // Навигация: стрелки
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', () => this.prevSlide());
    }
    
    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', () => this.nextSlide());
    }

    // Навигация: точки
    this.dots.forEach(dot => {
      dot.addEventListener('click', (e) => {
        const index = parseInt(e.target.dataset.index);
        this.goToSlide(index);
      });
    });

    // Клавиатурная навигация
    document.addEventListener('keydown', (e) => {
      if (!this.isSliderInViewport()) return;
      
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.prevSlide();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.nextSlide();
      }
    });

    // Ползунок: Mouse events
    this.initDragEvents();

    // Ползунок: Touch events
    this.initTouchEvents();
  }

  // ============================================
  // DRAG EVENTS (MOUSE)
  // ============================================
  
  initDragEvents() {
    const activeSlide = this.getActiveSlide();
    if (!activeSlide) return;

    const handle = activeSlide.querySelector('.before-after-slider__handle');
    const container = activeSlide.querySelector('.before-after-slider__container');

    if (!handle || !container) return;

    handle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.isDragging = true;
      this.startX = e.clientX;
      container.style.cursor = 'ew-resize';
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      
      // Используем requestAnimationFrame для плавности
      if (this.animationFrame) {
        cancelAnimationFrame(this.animationFrame);
      }
      
      this.animationFrame = requestAnimationFrame(() => {
        this.updateSliderPosition(e.clientX, container);
      });
    });

    document.addEventListener('mouseup', () => {
      if (this.isDragging) {
        this.isDragging = false;
        const activeSlide = this.getActiveSlide();
        if (activeSlide) {
          const container = activeSlide.querySelector('.before-after-slider__container');
          if (container) {
            container.style.cursor = '';
          }
        }
      }
    });

    // Клик по контейнеру для быстрого перемещения ползунка
    container.addEventListener('click', (e) => {
      if (this.isDragging) return;
      this.updateSliderPosition(e.clientX, container);
    });
  }

  // ============================================
  // TOUCH EVENTS (MOBILE)
  // ============================================
  
  initTouchEvents() {
    const activeSlide = this.getActiveSlide();
    if (!activeSlide) return;

    const handle = activeSlide.querySelector('.before-after-slider__handle');
    const container = activeSlide.querySelector('.before-after-slider__container');

    if (!handle || !container) return;

    handle.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.isDragging = true;
      this.startX = e.touches[0].clientX;
    }, { passive: false });

    document.addEventListener('touchmove', (e) => {
      if (!this.isDragging) return;
      
      if (this.animationFrame) {
        cancelAnimationFrame(this.animationFrame);
      }
      
      this.animationFrame = requestAnimationFrame(() => {
        this.updateSliderPosition(e.touches[0].clientX, container);
      });
    }, { passive: false });

    document.addEventListener('touchend', () => {
      this.isDragging = false;
    });
  }

  // ============================================
  // ОБНОВЛЕНИЕ ПОЗИЦИИ ПОЛЗУНКА
  // ============================================
  
  updateSliderPosition(clientX, container) {
    const rect = container.getBoundingClientRect();
    const containerWidth = rect.width;
    const offsetX = clientX - rect.left;
    
    // Рассчитываем процент (0-100%)
    let percentage = (offsetX / containerWidth) * 100;
    
    // Ограничения: Min 0%, Max 100%
    percentage = Math.max(0, Math.min(100, percentage));
    
    this.currentPosition = percentage;
    this.applySliderPosition();
  }

  applySliderPosition() {
    const activeSlide = this.getActiveSlide();
    if (!activeSlide) return;

    const afterImage = activeSlide.querySelector('.before-after-slider__image--after');
    const handle = activeSlide.querySelector('.before-after-slider__handle');

    if (afterImage && handle) {
      afterImage.style.width = `${this.currentPosition}%`;
      handle.style.left = `${this.currentPosition}%`;
    }
  }

  // ============================================
  // НАВИГАЦИЯ МЕЖДУ СЛАЙДАМИ
  // ============================================
  
  prevSlide() {
    if (this.currentSlide > 0) {
      this.goToSlide(this.currentSlide - 1);
    } else {
      this.goToSlide(this.totalSlides - 1); // Циклическая навигация
    }
  }

  nextSlide() {
    if (this.currentSlide < this.totalSlides - 1) {
      this.goToSlide(this.currentSlide + 1);
    } else {
      this.goToSlide(0); // Циклическая навигация
    }
  }

  goToSlide(index) {
    if (index < 0 || index >= this.totalSlides) return;
    
    this.currentSlide = index;
    this.currentPosition = 50; // Сбрасываем позицию ползунка
    this.updateSlider();
  }

  updateSlider() {
    // Обновляем активный слайд
    this.slides.forEach((slide, index) => {
      if (index === this.currentSlide) {
        slide.classList.add('is-active');
      } else {
        slide.classList.remove('is-active');
      }
    });

    // Обновляем точки
    this.dots.forEach((dot, index) => {
      if (index === this.currentSlide) {
        dot.classList.add('is-active');
      } else {
        dot.classList.remove('is-active');
      }
    });

    // Обновляем счетчик
    if (this.currentSlideEl) {
      this.currentSlideEl.textContent = (this.currentSlide + 1).toString().padStart(2, '0');
    }

    // Применяем позицию ползунка
    this.applySliderPosition();

    // Переинициализируем drag events для нового слайда
    this.initDragEvents();
    this.initTouchEvents();
  }

  getActiveSlide() {
    return this.slides[this.currentSlide];
  }

  isSliderInViewport() {
    if (!this.slider) return false;
    const rect = this.slider.getBoundingClientRect();
    return (
      rect.top < window.innerHeight &&
      rect.bottom >= 0
    );
  }
}

// Функция инициализации
export function initBeforeAfterSlider() {
  const sliderElement = document.getElementById('beforeAfterSlider');
  
  if (sliderElement) {
    new BeforeAfterSlider();
  }
}