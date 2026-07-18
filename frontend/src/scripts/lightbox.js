// frontend/src/scripts/lightbox.js

/**
 * Модуль Lightbox галереи
 * 
 * Реализует:
 * - Открытие/закрытие модального окна
 * - Навигацию между работами (стрелки, клавиатура, свайпы)
 * - Интерактивный слайдер "До/После" внутри Lightbox
 * - History API для обновления URL
 * - Body scroll lock при открытии
 */

export class GalleryLightbox {
  constructor() {
    this.lightbox = document.getElementById('lightbox');
    this.overlay = document.getElementById('lightboxOverlay');
    this.closeBtn = document.getElementById('lightboxClose');
    this.prevBtn = document.getElementById('lightboxPrev');
    this.nextBtn = document.getElementById('lightboxNext');
    this.counter = document.getElementById('lightboxCounter');
    
    this.currentIndex = 0;
    this.works = [];
    this.isOpen = false;
    
    // Элементы слайдера
    this.imageAfterContainer = document.getElementById('lightboxImageAfterContainer');
    this.sliderHandle = document.getElementById('lightboxSliderHandle');
    this.labelBefore = document.getElementById('lightboxLabelBefore');
    this.labelAfter = document.getElementById('lightboxLabelAfter');
    
    this.isDragging = false;
    this.startX = 0;
    this.currentPosition = 50;
    this.animationFrame = null;
    
    this.init();
  }

  init() {
    if (!this.lightbox) return;
    
    this.bindEvents();
    this.handleInitialURL();
  }

  bindEvents() {
    // Клик по карточке галереи
    document.addEventListener('click', (e) => {
      const card = e.target.closest('.gallery-masonry__item');
      if (card) {
        e.preventDefault();
        const slug = card.getAttribute('data-slug');
        this.openBySlug(slug);
      }
    });
    
    // Закрытие
    this.closeBtn.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', () => this.close());
    
    // Навигация
    this.prevBtn.addEventListener('click', () => this.prev());
    this.nextBtn.addEventListener('click', () => this.next());
    
    // Клавиатура
    document.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      
      if (e.key === 'Escape') {
        this.close();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.prev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.next();
      }
    });
    
    // Слайдер "До/После"
    this.initSliderEvents();
    
    // Обработка кнопок "Назад/Вперед" в браузере
    window.addEventListener('popstate', (e) => {
      if (e.state && e.state.lightbox) {
        this.openBySlug(e.state.slug, false);
      } else {
        this.close(false);
      }
    });
  }

  // ============================================
  // ОТКРЫТИЕ LIGHTBOX
  // ============================================
  
  async openBySlug(slug, updateHistory = true) {
    try {
      // Получаем данные работы через API
      const response = await fetch(`/api/gallery/${slug}`);
      if (!response.ok) throw new Error('Failed to load work');
      
      const work = await response.json();
      
      // Находим индекс работы в общем списке
      const allCards = document.querySelectorAll('.gallery-masonry__item');
      allCards.forEach((card, index) => {
        if (card.getAttribute('data-slug') === slug) {
          this.currentIndex = index;
        }
      });
      
      // Сохраняем все работы для навигации
      this.works = Array.from(allCards).map(card => ({
        slug: card.getAttribute('data-slug'),
        data: null // Будем загружать по мере необходимости
      }));
      
      // Отображаем работу
      this.displayWork(work);
      
      // Показываем Lightbox
      this.show();
      
      // Обновляем URL
      if (updateHistory) {
        window.history.pushState({ lightbox: true, slug }, '', `/gallery/${slug}`);
      }
      
    } catch (error) {
      console.error('Error opening lightbox:', error);
    }
  }

  show() {
    this.lightbox.style.display = 'flex';
    document.body.classList.add('lightbox-open');
    this.isOpen = true;
  }

  close(updateHistory = true) {
    this.lightbox.style.display = 'none';
    document.body.classList.remove('lightbox-open');
    this.isOpen = false;
    
    if (updateHistory && window.location.pathname.includes('/gallery/')) {
      window.history.pushState(null, '', '/gallery');
    }
  }

  // ============================================
  // НАВИГАЦИЯ
  // ============================================
  
  prev() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      this.navigateToWork(this.currentIndex);
    } else {
      // Циклическая навигация
      this.currentIndex = this.works.length - 1;
      this.navigateToWork(this.currentIndex);
    }
  }

  next() {
    if (this.currentIndex < this.works.length - 1) {
      this.currentIndex++;
      this.navigateToWork(this.currentIndex);
    } else {
      // Циклическая навигация
      this.currentIndex = 0;
      this.navigateToWork(this.currentIndex);
    }
  }

  async navigateToWork(index) {
    const slug = this.works[index].slug;
    
    try {
      const response = await fetch(`/api/gallery/${slug}`);
      if (!response.ok) throw new Error('Failed to load work');
      
      const work = await response.json();
      this.displayWork(work);
      
      // Обновляем URL
      window.history.replaceState({ lightbox: true, slug }, '', `/gallery/${slug}`);
      
    } catch (error) {
      console.error('Error navigating to work:', error);
    }
  }

  // ============================================
  // ОТОБРАЖЕНИЕ РАБОТЫ
  // ============================================
  
  displayWork(work) {
    // Заголовок
    document.getElementById('lightboxTitle').textContent = work.title;
    
    // Описание
    document.getElementById('lightboxDescription').textContent = work.description || 'Описание отсутствует';
    
    // Бейджи
    const badgesContainer = document.getElementById('lightboxBadges');
    badgesContainer.innerHTML = '';
    
    if (work.category_name) {
      const serviceBadge = document.createElement('span');
      serviceBadge.className = 'lightbox__badge lightbox__badge--service';
      serviceBadge.textContent = work.category_name;
      badgesContainer.appendChild(serviceBadge);
    }
    
    if (work.work_duration_days) {
      const durationBadge = document.createElement('span');
      durationBadge.className = 'lightbox__badge lightbox__badge--duration';
      durationBadge.textContent = `${work.work_duration_days} дней`;
      badgesContainer.appendChild(durationBadge);
    }
    
    // Изображения
    const imageBefore = document.getElementById('lightboxImageBefore');
    const imageAfter = document.getElementById('lightboxImageAfter');
    
    if (work.images && work.images.before && work.images.before.length > 0) {
      imageBefore.src = work.images.before[0].file_path;
      imageBefore.alt = `${work.title} - До`;
    }
    
    if (work.images && work.images.after && work.images.after.length > 0) {
      imageAfter.src = work.images.after[0].file_path;
      imageAfter.alt = `${work.title} - После`;
    }
    
    // Показываем/скрываем слайдер
    const hasBeforeAfter = work.images && work.images.before && work.images.before.length > 0 && 
                           work.images && work.images.after && work.images.after.length > 0;
    
    if (hasBeforeAfter) {
      this.imageAfterContainer.style.display = 'block';
      this.sliderHandle.style.display = 'block';
      this.labelBefore.style.display = 'block';
      this.labelAfter.style.display = 'block';
      this.currentPosition = 50;
      this.updateSliderPosition();
    } else {
      this.imageAfterContainer.style.display = 'none';
      this.sliderHandle.style.display = 'none';
      this.labelBefore.style.display = 'none';
      this.labelAfter.style.display = 'none';
    }
    
    // Обновляем счетчик
    this.counter.textContent = `${String(this.currentIndex + 1).padStart(2, '0')} / ${String(this.works.length).padStart(2, '0')}`;
  }

  // ============================================
  // СЛАЙДЕР "ДО/ПОСЛЕ"
  // ============================================
  
  initSliderEvents() {
    // Mouse events
    this.sliderHandle.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.isDragging = true;
      this.startX = e.clientX;
    });
    
    document.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      
      if (this.animationFrame) {
        cancelAnimationFrame(this.animationFrame);
      }
      
      this.animationFrame = requestAnimationFrame(() => {
        this.updateSliderFromMouse(e.clientX);
      });
    });
    
    document.addEventListener('mouseup', () => {
      this.isDragging = false;
    });
    
    // Touch events
    this.sliderHandle.addEventListener('touchstart', (e) => {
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
        this.updateSliderFromMouse(e.touches[0].clientX);
      });
    }, { passive: false });
    
    document.addEventListener('touchend', () => {
      this.isDragging = false;
    });
  }

  updateSliderFromMouse(clientX) {
    const container = this.imageAfterContainer.parentElement;
    const rect = container.getBoundingClientRect();
    const offsetX = clientX - rect.left;
    
    let percentage = (offsetX / rect.width) * 100;
    percentage = Math.max(0, Math.min(100, percentage));
    
    this.currentPosition = percentage;
    this.updateSliderPosition();
  }

  updateSliderPosition() {
    this.imageAfterContainer.style.width = `${this.currentPosition}%`;
    this.sliderHandle.style.left = `${this.currentPosition}%`;
  }

  // ============================================
  // ОБРАБОТКА НАЧАЛЬНОГО URL
  // ============================================
  
  handleInitialURL() {
    const path = window.location.pathname;
    if (path.includes('/gallery/') && path !== '/gallery') {
      const slug = path.split('/gallery/')[1];
      if (slug) {
        setTimeout(() => {
          this.openBySlug(slug, false);
        }, 100);
      }
    }
  }
}

// Функция инициализации
export function initLightbox() {
  new GalleryLightbox();
}