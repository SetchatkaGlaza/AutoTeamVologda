// frontend/src/scripts/bookingFormFull.js

/**
 * Модуль формы записи (полная версия)
 * 
 * Реализует:
 * - Валидацию полей в реальном времени
 * - Маску для телефона
 * - AJAX-отправку с CSRF-защитой
 * - Success-state с анимацией
 * - Счётчик символов в комментарии
 */

export class BookingFormFull {
  constructor() {
    this.form = document.getElementById('bookingFormFull');
    this.submitBtn = document.getElementById('bookingSubmitBtnFull');
    this.successBlock = document.getElementById('bookingSuccessFull');
    
    if (!this.form) return;
    
    this.commentField = document.getElementById('bookingCommentFull');
    this.commentCount = document.getElementById('bookingCommentCountFull');
    
    this.isSubmitting = false;
    
    this.init();
  }

  init() {
    this.cacheFields();
    this.bindEvents();
    this.initPhoneMask();
    this.initCommentCounter();
  }

  cacheFields() {
    this.fields = {
      name: {
        input: document.getElementById('bookingNameFull'),
        error: document.getElementById('bookingNameFullError'),
        validate: (value) => {
          if (!value.trim()) return 'Введите ваше имя';
          if (value.trim().length < 2) return 'Имя должно содержать минимум 2 символа';
          return null;
        }
      },
      phone: {
        input: document.getElementById('bookingPhoneFull'),
        error: document.getElementById('bookingPhoneFullError'),
        validate: (value) => {
          const digits = value.replace(/\D/g, '');
          if (!digits) return 'Введите номер телефона';
          if (digits.length < 11) return 'Номер телефона слишком короткий';
          return null;
        }
      },
      email: {
        input: document.getElementById('bookingEmailFull'),
        error: document.getElementById('bookingEmailFullError'),
        validate: (value) => {
          if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            return 'Введите корректный email';
          }
          return null;
        }
      },
      service: {
        input: document.getElementById('bookingServiceFull'),
        error: document.getElementById('bookingServiceFullError'),
        validate: (value) => {
          if (!value) return 'Выберите услугу';
          return null;
        }
      },
      consent: {
        input: document.getElementById('bookingConsentFull'),
        error: document.getElementById('bookingConsentFullError'),
        validate: (checked) => {
          if (!checked) return 'Необходимо согласие на обработку данных';
          return null;
        }
      }
    };
  }

  bindEvents() {
    // Валидация при потере фокуса
    Object.values(this.fields).forEach(field => {
      if (field.input) {
        const eventType = field.input.type === 'checkbox' ? 'change' : 'blur';
        field.input.addEventListener(eventType, () => {
          this.validateField(field);
        });
        
        // Убираем ошибку при вводе
        field.input.addEventListener('input', () => {
          this.clearFieldError(field);
        });
      }
    });

    // Отправка формы
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });
  }

  // ============================================
  // МАСКА ТЕЛЕФОНА
  // ============================================
  
  initPhoneMask() {
    const phoneInput = this.fields.phone.input;
    if (!phoneInput) return;

    phoneInput.addEventListener('input', (e) => {
      let value = e.target.value.replace(/\D/g, '');
      
      if (value.length > 11) {
        value = value.substring(0, 11);
      }
      
      let formatted = '+7';
      if (value.length > 0) {
        if (value[0] === '8') {
          value = '7' + value.substring(1);
        }
        if (value[0] !== '7') {
          value = '7' + value;
        }
        
        formatted = '+7';
        if (value.length > 1) {
          formatted += ' (' + value.substring(1, 4);
        }
        if (value.length >= 5) {
          formatted += ') ' + value.substring(4, 7);
        }
        if (value.length >= 8) {
          formatted += '-' + value.substring(7, 9);
        }
        if (value.length >= 10) {
          formatted += '-' + value.substring(9, 11);
        }
      }
      
      e.target.value = formatted;
    });

    phoneInput.addEventListener('focus', (e) => {
      if (!e.target.value) {
        e.target.value = '+7 (';
      }
    });

    phoneInput.addEventListener('blur', (e) => {
      if (e.target.value === '+7 (' || e.target.value === '+7') {
        e.target.value = '';
      }
    });
  }

  // ============================================
  // СЧЁТЧИК СИМВОЛОВ
  // ============================================
  
  initCommentCounter() {
    if (this.commentField && this.commentCount) {
      this.commentField.addEventListener('input', () => {
        this.commentCount.textContent = this.commentField.value.length;
      });
    }
  }

  // ============================================
  // ВАЛИДАЦИЯ
  // ============================================
  
  validateField(field) {
    const value = field.input.type === 'checkbox' ? field.input.checked : field.input.value;
    const error = field.validate(value);
    
    if (error) {
      this.showFieldError(field, error);
      return false;
    } else {
      this.clearFieldError(field);
      this.showFieldSuccess(field);
      return true;
    }
  }

  showFieldError(field, message) {
    field.input.classList.add('error');
    field.input.classList.remove('success');
    if (field.error) {
      field.error.textContent = message;
      field.error.style.display = 'block';
    }
  }

  clearFieldError(field) {
    field.input.classList.remove('error');
    if (field.error) {
      field.error.textContent = '';
      field.error.style.display = 'none';
    }
  }

  showFieldSuccess(field) {
    field.input.classList.add('success');
    setTimeout(() => {
      field.input.classList.remove('success');
    }, 1000);
  }

  validateAll() {
    let isValid = true;
    Object.values(this.fields).forEach(field => {
      if (!this.validateField(field)) {
        isValid = false;
      }
    });
    return isValid;
  }

  // ============================================
  // ОТПРАВКА ФОРМЫ
  // ============================================
  
  async handleSubmit() {
    if (this.isSubmitting) return;
    
    // Валидация всех полей
    if (!this.validateAll()) {
      // Прокручиваем к первой ошибке
      const firstError = this.form.querySelector('.error');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstError.focus();
      }
      return;
    }

    this.isSubmitting = true;
    this.setLoadingState(true);

    try {
      const formData = new FormData(this.form);
      const data = {
        name: formData.get('name'),
        phone: formData.get('phone'),
        email: formData.get('email'),
        service_id: formData.get('service_id'),
        car_model: formData.get('car_model'),
        desired_date: formData.get('desired_date'),
        desired_time_slot: formData.get('desired_time_slot'),
        comment: formData.get('comment'),
      };

      const csrfToken = formData.get('_csrf');

      const response = await fetch('/api/bookings', {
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
        this.showError(result.message || 'Произошла ошибка при отправке заявки');
      }

    } catch (error) {
      console.error('Booking form error:', error);
      this.showError('Произошла ошибка при отправке. Попробуйте позже или позвоните нам.');
    } finally {
      this.isSubmitting = false;
      this.setLoadingState(false);
    }
  }

  setLoadingState(isLoading) {
    if (!this.submitBtn) return;
    
    const textEl = this.submitBtn.querySelector('.booking-form-full__submit-text');
    const loaderEl = this.submitBtn.querySelector('.booking-form-full__submit-loader');
    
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
        
        // Прокручиваем к началу страницы
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 400);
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
export function initBookingFormFull() {
  new BookingFormFull();
}