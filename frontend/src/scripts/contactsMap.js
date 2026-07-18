// frontend/src/scripts/contactsMap.js

/**
 * Модуль интерактивной карты контактов
 * 
 * Реализует:
 * - Lazy-загрузку Яндекс.Карт через IntersectionObserver
 * - Кастомный SVG-маркер с логотипом ATV
 * - Пульсирующее кольцо под маркером
 * - Кастомное инфоокно (не стандартное API)
 * - Fallback на iframe, если API недоступен
 */

export class ContactsMap {
  constructor() {
    this.mapContainer = document.getElementById('contactsMap');
    this.map = null;
    this.isInitialized = false;
    
    if (!this.mapContainer) return;
    
    this.lat = parseFloat(this.mapContainer.dataset.lat) || 59.2239;
    this.lng = parseFloat(this.mapContainer.dataset.lng) || 39.8847;
    this.zoom = parseInt(this.mapContainer.dataset.zoom) || 16;
    
    this.init();
  }

  init() {
    // Lazy-загрузка карты через IntersectionObserver
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !this.isInitialized) {
          this.loadYandexMaps();
          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '200px', // Начинаем загрузку за 200px до появления
    });
    
    observer.observe(this.mapContainer);
  }

  loadYandexMaps() {
    // Проверяем, есть ли API-ключ в настройках
    // Если нет — используем iframe fallback
    const apiKey = window.yandexMapsApiKey || '';
    
    if (!apiKey) {
      this.showIframeFallback();
      return;
    }
    
    // Динамически загружаем скрипт Яндекс.Карт
    const script = document.createElement('script');
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${apiKey}&lang=ru_RU`;
    script.async = true;
    
    script.onload = () => {
      ymaps.ready(() => {
        this.initMap();
      });
    };
    
    script.onerror = () => {
      console.warn('Failed to load Yandex Maps API, showing iframe fallback');
      this.showIframeFallback();
    };
    
    document.head.appendChild(script);
  }

  initMap() {
    if (this.isInitialized) return;
    
    // Создаем карту
    this.map = new ymaps.Map(this.mapContainer, {
      center: [this.lat, this.lng],
      zoom: this.zoom,
      controls: ['zoomControl', 'geolocationControl'],
    });
    
    // Отключаем лишние элементы интерфейса
    this.map.behaviors.disable('scrollZoom');
    
    // Создаем кастомный маркер с пульсирующим кольцом
    const placemark = new ymaps.Placemark(
      [this.lat, this.lng],
      {
        hintContent: 'AutoTeamVologda',
        balloonContent: `
          <div style="padding: 16px; font-family: 'Manrope', sans-serif; min-width: 250px;">
            <strong style="font-size: 18px; color: #111111; display: block; margin-bottom: 8px;">
              AutoTeamVologda
            </strong>
            <p style="margin: 0 0 12px 0; color: #6B7280; font-size: 14px; line-height: 1.5;">
              Премиальное детейлинг-ателье в Вологде
            </p>
            <a href="tel:+79997909091" style="color: #0EA5E9; text-decoration: none; font-weight: 600; font-size: 16px;">
              +7 (999) 790-90-91
            </a>
          </div>
        `,
      },
      {
        iconLayout: 'default#imageWithContent',
        iconImageHref: '', // Пустая строка, используем custom layout
        iconImageSize: [48, 48],
        iconImageOffset: [-24, -48],
        iconContentOffset: [0, 0],
        iconLayout: ymaps.templateLayoutFactory.createClass(
          `<div style="
            width: 48px;
            height: 48px;
            background: #111111;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #FFFFFF;
            font-family: 'Sora', sans-serif;
            font-weight: 700;
            font-size: 16px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            position: relative;
            cursor: pointer;
          ">
            ATV
            <div style="
              position: absolute;
              bottom: -8px;
              left: 50%;
              transform: translateX(-50%);
              width: 0;
              height: 0;
              border-left: 8px solid transparent;
              border-right: 8px solid transparent;
              border-top: 8px solid #111111;
            "></div>
          </div>`
        ),
      }
    );
    
    this.map.geoObjects.add(placemark);
    
    // Добавляем пульсирующий круг под маркером
    const circle = new ymaps.Circle(
      [[this.lat, this.lng], 50],
      {},
      {
        fillColor: 'rgba(14, 165, 233, 0.2)',
        strokeColor: 'rgba(14, 165, 233, 0.5)',
        strokeWidth: 2,
        borderRadius: '50%',
      }
    );
    this.map.geoObjects.add(circle);
    
    this.isInitialized = true;
  }

  showIframeFallback() {
    this.mapContainer.innerHTML = `
      <iframe 
        src="https://yandex.ru/map-widget/v1/?ll=${this.lng}%2C${this.lat}&z=${this.zoom}&pt=${this.lng},${this.lat},pm2rdm"
        width="100%"
        height="100%"
        frameborder="0"
        style="border: 0; border-radius: 0;"
        allowfullscreen
        loading="lazy"
      ></iframe>
    `;
    
    this.isInitialized = true;
  }
}

// ============================================
// ГАЛЕРЕЯ "КАК ДОБРАТЬСЯ"
// ============================================

export class DirectionsGallery {
  constructor() {
    this.slider = document.getElementById('directionsSlider');
    this.prevBtn = document.getElementById('directionsPrev');
    this.nextBtn = document.getElementById('directionsNext');
    this.dots = document.querySelectorAll('.contacts-directions__gallery-dot');
    
    if (!this.slider) return;
    
    this.slides = this.slider.querySelectorAll('.contacts-directions__gallery-slide');
    this.currentIndex = 0;
    this.totalSlides = this.slides.length;
    
    this.init();
  }

  init() {
    // Навигация стрелками
    if (this.prevBtn) {
      this.prevBtn.addEventListener('click', () => this.prev());
    }
    
    if (this.nextBtn) {
      this.nextBtn.addEventListener('click', () => this.next());
    }
    
    // Навигация точками
    this.dots.forEach(dot => {
      dot.addEventListener('click', (e) => {
        const index = parseInt(e.target.dataset.index);
        this.goToSlide(index);
      });
    });
    
    // Автопрокрутка каждые 5 секунд
    this.autoPlayInterval = setInterval(() => {
      this.next();
    }, 5000);
    
    // Пауза при наведении
    this.slider.addEventListener('mouseenter', () => {
      clearInterval(this.autoPlayInterval);
    });
    
    this.slider.addEventListener('mouseleave', () => {
      this.autoPlayInterval = setInterval(() => {
        this.next();
      }, 5000);
    });
  }

  prev() {
    if (this.currentIndex > 0) {
      this.goToSlide(this.currentIndex - 1);
    } else {
      this.goToSlide(this.totalSlides - 1);
    }
  }

  next() {
    if (this.currentIndex < this.totalSlides - 1) {
      this.goToSlide(this.currentIndex + 1);
    } else {
      this.goToSlide(0);
    }
  }

  goToSlide(index) {
    // Убираем активный класс со всех слайдов
    this.slides.forEach(slide => {
      slide.classList.remove('is-active');
    });
    
    // Убираем активный класс со всех точек
    this.dots.forEach(dot => {
      dot.classList.remove('is-active');
    });
    
    // Добавляем активный класс на целевой слайд
    this.slides[index].classList.add('is-active');
    
    // Добавляем активный класс на целевую точку
    this.dots[index].classList.add('is-active');
    
    this.currentIndex = index;
  }
}

// ============================================
// ФОРМА ОБРАТНОЙ СВЯЗИ
// ============================================

export class ContactForm {
  constructor() {
    this.form = document.getElementById('contactsForm');
    this.submitBtn = document.getElementById('contactSubmitBtn');
    this.successBlock = document.getElementById('contactSuccess');
    this.successCloseBtn = document.getElementById('contactSuccessClose');
    
    if (!this.form) return;
    
    this.messageField = document.getElementById('contactMessage');
    this.messageCount = document.getElementById('contactMessageCount');
    
    this.isSubmitting = false;
    
    this.init();
  }

  init() {
    // Счётчик символов в сообщении
    if (this.messageField && this.messageCount) {
      this.messageField.addEventListener('input', () => {
        this.messageCount.textContent = this.messageField.value.length;
      });
    }
    
    // Кнопка "Отправить еще"
    if (this.successCloseBtn) {
      this.successCloseBtn.addEventListener('click', () => {
        this.resetForm();
      });
    }
    
    // Отправка формы
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });
  }

  async handleSubmit() {
    if (this.isSubmitting) return;
    
    // Валидация
    if (!this.validateForm()) {
      return;
    }
    
    this.isSubmitting = true;
    this.setLoadingState(true);
    
    try {
      const formData = new FormData(this.form);
      const data = {
        name: formData.get('name'),
        contact: formData.get('contact'),
        subject: formData.get('subject'),
        message: formData.get('message'),
      };
      
      const csrfToken = formData.get('_csrf');
      
      const response = await fetch('/api/contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(data),
      });
      
      const result = await response.json();
      
      if (response.ok && result.success) {
        this.showSuccessState();
      } else {
        this.showError(result.message || 'Произошла ошибка при отправке сообщения');
      }
      
    } catch (error) {
      console.error('Contact form error:', error);
      this.showError('Произошла ошибка при отправке. Попробуйте позже.');
    } finally {
      this.isSubmitting = false;
      this.setLoadingState(false);
    }
  }

  validateForm() {
    let isValid = true;
    
    // Имя
    const nameInput = document.getElementById('contactName');
    const nameError = document.getElementById('contactNameError');
    if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
      this.showFieldError(nameInput, nameError, 'Имя должно содержать минимум 2 символа');
      isValid = false;
    } else {
      this.clearFieldError(nameInput, nameError);
    }
    
    // Контакт
    const contactInput = document.getElementById('contactContact');
    const contactError = document.getElementById('contactContactError');
    const contactValue = contactInput.value.trim();
    const isPhone = /^\+?[0-9\s\-\(\)]{10,20}$/.test(contactValue);
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue);
    
    if (!contactValue || (!isPhone && !isEmail)) {
      this.showFieldError(contactInput, contactError, 'Введите корректный телефон или email');
      isValid = false;
    } else {
      this.clearFieldError(contactInput, contactError);
    }
    
    // Тема
    const subjectInput = document.getElementById('contactSubject');
    const subjectError = document.getElementById('contactSubjectError');
    if (!subjectInput.value) {
      this.showFieldError(subjectInput, subjectError, 'Выберите тему обращения');
      isValid = false;
    } else {
      this.clearFieldError(subjectInput, subjectError);
    }
    
    // Сообщение
    const messageError = document.getElementById('contactMessageError');
    if (!this.messageField.value.trim() || this.messageField.value.trim().length < 10) {
      this.showFieldError(this.messageField, messageError, 'Сообщение должно содержать минимум 10 символов');
      isValid = false;
    } else {
      this.clearFieldError(this.messageField, messageError);
    }
    
    return isValid;
  }

  showFieldError(input, errorElement, message) {
    input.classList.add('error');
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.style.display = 'block';
    }
  }

  clearFieldError(input, errorElement) {
    input.classList.remove('error');
    if (errorElement) {
      errorElement.textContent = '';
      errorElement.style.display = 'none';
    }
  }

  setLoadingState(isLoading) {
    if (!this.submitBtn) return;
    
    const textEl = this.submitBtn.querySelector('.contacts-form__submit-text');
    const loaderEl = this.submitBtn.querySelector('.contacts-form__submit-loader');
    
    if (isLoading) {
      this.submitBtn.classList.add('is-loading');
      if (textEl) textEl.style.display = 'none';
      if (loaderEl) loaderEl.style.display = 'flex';
    } else {
      this.submitBtn.classList.remove('is-loading');
      if (textEl) textEl.style.display = 'inline';
      if (loaderEl) loaderEl.style.display = 'none';
    }
  }

  showSuccessState() {
    // Скрываем форму с анимацией
    this.form.style.opacity = '0';
    this.form.style.transform = 'scale(0.95)';
    this.form.style.transition = 'all 0.4s ease';
    
    setTimeout(() => {
      this.form.style.display = 'none';
      
      // Показываем success state
      if (this.successBlock) {
        this.successBlock.style.display = 'block';
      }
    }, 400);
  }

  resetForm() {
    if (this.form) {
      this.form.reset();
      this.form.style.opacity = '1';
      this.form.style.transform = 'scale(1)';
      this.form.style.display = 'block';
    }
    
    if (this.successBlock) {
      this.successBlock.style.display = 'none';
    }
    
    // Сбрасываем счётчик
    if (this.messageCount) {
      this.messageCount.textContent = '0';
    }
  }

  showError(message) {
    // Показываем уведомление об ошибке
    const errorNotification = document.createElement('div');
    errorNotification.className = 'form-notification form-notification--error';
    errorNotification.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      <span>${message}</span>
    `;
    
    this.form.appendChild(errorNotification);
    
    // Автоматически скрываем через 5 секунд
    setTimeout(() => {
      errorNotification.style.opacity = '0';
      setTimeout(() => errorNotification.remove(), 300);
    }, 5000);
  }
}

// Функция инициализации
export function initContactsPage() {
  new ContactsMap();
  new DirectionsGallery();
  new ContactForm();
}