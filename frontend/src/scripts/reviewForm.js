// frontend/src/scripts/reviewForm.js

/**
 * Модуль страницы отзывов
 * 
 * Реализует:
 * - Открытие/закрытие модального окна с формой отзыва
 * - Интерактивные звёзды рейтинга
 * - Маску для телефона
 * - AJAX-отправку формы с валидацией
 * - Подгрузку отзывов через кнопку "Показать еще"
 * - Кнопку "Читать полностью" для длинных отзывов
 */

export class ReviewManager {
  constructor() {
    this.modal = document.getElementById('reviewModal');
    this.overlay = document.getElementById('reviewModalOverlay');
    this.closeBtn = document.getElementById('reviewModalClose');
    this.openBtn = document.getElementById('openReviewModal');
    this.openBtnEmpty = document.getElementById('openReviewModalEmpty');
    this.successCloseBtn = document.getElementById('reviewSuccessClose');
    
    this.form = document.getElementById('reviewForm');
    this.submitBtn = document.getElementById('reviewSubmitBtn');
    this.successBlock = document.getElementById('reviewSuccess');
    
    this.ratingContainer = document.getElementById('reviewRating');
    this.ratingValue = document.getElementById('reviewRatingValue');
    this.stars = this.ratingContainer ? this.ratingContainer.querySelectorAll('.review-rating__star') : [];
    
    this.commentField = document.getElementById('reviewComment');
    this.commentCount = document.getElementById('reviewCommentCount');
    
    this.loadMoreBtn = document.getElementById('reviewsLoadMoreBtn');
    this.reviewsGrid = document.getElementById('reviewsGrid');
    
    this.currentPage = 1;
    this.selectedRating = 0;
    this.isSubmitting = false;
    
    this.init();
  }

  init() {
    // Открытие модалки
    if (this.openBtn) {
      this.openBtn.addEventListener('click', () => this.openModal());
    }
    
    if (this.openBtnEmpty) {
      this.openBtnEmpty.addEventListener('click', () => this.openModal());
    }
    
    // Закрытие модалки
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.closeModal());
    }
    
    if (this.overlay) {
      this.overlay.addEventListener('click', () => this.closeModal());
    }
    
    if (this.successCloseBtn) {
      this.successCloseBtn.addEventListener('click', () => this.closeModal());
    }
    
    // Клавиша Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modal && this.modal.style.display !== 'none') {
        this.closeModal();
      }
    });
    
    // Интерактивные звёзды
    this.initRatingStars();
    
    // Счётчик символов в комментарии
    if (this.commentField && this.commentCount) {
      this.commentField.addEventListener('input', () => {
        this.commentCount.textContent = this.commentField.value.length;
      });
    }
    
    // Маска телефона
    this.initPhoneMask();
    
    // Отправка формы
    if (this.form) {
      this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    }
    
    // Кнопка "Читать полностью"
    this.initReadMoreButtons();
    
    // Кнопка "Показать еще"
    if (this.loadMoreBtn) {
      this.loadMoreBtn.addEventListener('click', () => this.loadMoreReviews());
    }
  }

  // ============================================
  // МОДАЛЬНОЕ ОКНО
  // ============================================
  
  openModal() {
    if (!this.modal) return;
    this.modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }

  closeModal() {
    if (!this.modal) return;
    this.modal.style.display = 'none';
    document.body.style.overflow = '';
    
    // Сбрасываем форму
    this.resetForm();
  }

  resetForm() {
    if (this.form) {
      this.form.reset();
      this.form.style.display = 'flex';
    }
    
    if (this.successBlock) {
      this.successBlock.style.display = 'none';
    }
    
    // Сбрасываем звёзды
    this.selectedRating = 0;
    if (this.ratingValue) {
      this.ratingValue.value = '';
    }
    this.stars.forEach(star => {
      star.classList.remove('is-active');
    });
    
    // Сбрасываем счётчик
    if (this.commentCount) {
      this.commentCount.textContent = '0';
    }
  }

  // ============================================
  // ИНТЕРАКТИВНЫЕ ЗВЁЗДЫ
  // ============================================
  
  initRatingStars() {
    this.stars.forEach(star => {
      // Hover эффект
      star.addEventListener('mouseenter', () => {
        const value = parseInt(star.dataset.value);
        this.highlightStars(value, 'is-hovered');
      });
      
      star.addEventListener('mouseleave', () => {
        this.clearHoverState();
      });
      
      // Клик — выбор рейтинга
      star.addEventListener('click', () => {
        const value = parseInt(star.dataset.value);
        this.selectedRating = value;
        
        if (this.ratingValue) {
          this.ratingValue.value = value;
        }
        
        this.highlightStars(value, 'is-active');
      });
    });
  }

  highlightStars(value, className) {
    this.stars.forEach(star => {
      const starValue = parseInt(star.dataset.value);
      if (starValue <= value) {
        star.classList.add(className);
      } else {
        star.classList.remove(className);
      }
    });
  }

  clearHoverState() {
    this.stars.forEach(star => {
      star.classList.remove('is-hovered');
    });
  }

  // ============================================
  // МАСКА ТЕЛЕФОНА
  // ============================================
  
  initPhoneMask() {
    const phoneInput = document.getElementById('reviewPhone');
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
  // ОТПРАВКА ФОРМЫ
  // ============================================
  
  async handleSubmit(e) {
    e.preventDefault();
    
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
        customer_name: formData.get('customer_name'),
        phone: formData.get('phone'),
        rating: formData.get('rating'),
        comment: formData.get('comment'),
        service_id: formData.get('service_id'),
      };

      const csrfToken = formData.get('_csrf');

      const response = await fetch('/api/reviews', {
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
        this.showError(result.message || 'Произошла ошибка при отправке отзыва');
      }

    } catch (error) {
      console.error('Review form error:', error);
      this.showError('Произошла ошибка при отправке. Попробуйте позже.');
    } finally {
      this.isSubmitting = false;
      this.setLoadingState(false);
    }
  }

  validateForm() {
    let isValid = true;
    
    // Имя
    const nameInput = document.getElementById('reviewName');
    const nameError = document.getElementById('reviewNameError');
    if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
      this.showFieldError(nameInput, nameError, 'Имя должно содержать минимум 2 символа');
      isValid = false;
    } else {
      this.clearFieldError(nameInput, nameError);
    }
    
    // Телефон
    const phoneInput = document.getElementById('reviewPhone');
    const phoneError = document.getElementById('reviewPhoneError');
    const phoneDigits = phoneInput.value.replace(/\D/g, '');
    if (phoneDigits.length < 11) {
      this.showFieldError(phoneInput, phoneError, 'Введите корректный номер телефона');
      isValid = false;
    } else {
      this.clearFieldError(phoneInput, phoneError);
    }
    
    // Рейтинг
    const ratingError = document.getElementById('reviewRatingError');
    if (!this.selectedRating) {
      if (ratingError) {
        ratingError.textContent = 'Выберите оценку от 1 до 5';
        ratingError.style.display = 'block';
      }
      isValid = false;
    } else {
      if (ratingError) {
        ratingError.textContent = '';
        ratingError.style.display = 'none';
      }
    }
    
    // Комментарий
    const commentError = document.getElementById('reviewCommentError');
    if (!this.commentField.value.trim() || this.commentField.value.trim().length < 20) {
      this.showFieldError(this.commentField, commentError, 'Текст отзыва должен содержать минимум 20 символов');
      isValid = false;
    } else {
      this.clearFieldError(this.commentField, commentError);
    }
    
    // Чекбокс согласия
    const consentInput = document.getElementById('reviewConsent');
    const consentError = document.getElementById('reviewConsentError');
    if (!consentInput.checked) {
      if (consentError) {
        consentError.textContent = 'Необходимо согласие на обработку данных';
        consentError.style.display = 'block';
      }
      isValid = false;
    } else {
      if (consentError) {
        consentError.textContent = '';
        consentError.style.display = 'none';
      }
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
    
    const textEl = this.submitBtn.querySelector('.review-form__submit-text');
    const loaderEl = this.submitBtn.querySelector('.review-form__submit-loader');
    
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
    if (this.form) {
      this.form.style.opacity = '0';
      this.form.style.transform = 'scale(0.95)';
      this.form.style.transition = 'all 0.4s ease';
      
      setTimeout(() => {
        this.form.style.display = 'none';
        
        if (this.successBlock) {
          this.successBlock.style.display = 'block';
        }
      }, 400);
    }
  }

  showError(message) {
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
    
    setTimeout(() => {
      errorNotification.style.opacity = '0';
      setTimeout(() => errorNotification.remove(), 300);
    }, 5000);
  }

  // ============================================
  // КНОПКА "ЧИТАТЬ ПОЛНОСТЬЮ"
  // ============================================
  
  initReadMoreButtons() {
    const readMoreButtons = document.querySelectorAll('.review-card__read-more');
    
    readMoreButtons.forEach(button => {
      button.addEventListener('click', () => {
        const textElement = button.previousElementSibling;
        
        if (textElement.classList.contains('is-expanded')) {
          textElement.classList.remove('is-expanded');
          button.textContent = 'Читать полностью';
        } else {
          textElement.classList.add('is-expanded');
          button.textContent = 'Свернуть';
        }
      });
    });
  }

  // ============================================
  // КНОПКА "ПОКАЗАТЬ ЕЩЕ"
  // ============================================
  
  async loadMoreReviews() {
    if (!this.loadMoreBtn) return;
    
    this.currentPage++;
    
    const textEl = this.loadMoreBtn.querySelector('.reviews-load-more__text');
    const loaderEl = this.loadMoreBtn.querySelector('.reviews-load-more__loader');
    
    if (textEl) textEl.style.display = 'none';
    if (loaderEl) loaderEl.style.display = 'flex';
    this.loadMoreBtn.disabled = true;
    
    try {
      const response = await fetch(`/reviews?page=${this.currentPage}`, {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json',
        },
      });
      
      if (!response.ok) throw new Error('Failed to load reviews');
      
      const data = await response.json();
      
      if (data.success && data.reviews && data.reviews.length > 0) {
        // Рендерим новые карточки
        const newCardsHtml = data.reviews.map((review, index) => this.renderReviewCard(review, index)).join('');
        
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = newCardsHtml;
        
        Array.from(tempDiv.children).forEach((child, i) => {
          child.style.opacity = '0';
          child.style.transform = 'translateY(20px)';
          this.reviewsGrid.appendChild(child);
          
          setTimeout(() => {
            child.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
            child.style.opacity = '1';
            child.style.transform = 'translateY(0)';
          }, i * 80);
        });
        
        // Обновляем состояние кнопки
        if (!data.pagination.hasNext) {
          this.loadMoreBtn.style.display = 'none';
        } else {
          if (textEl) textEl.style.display = 'inline';
          if (loaderEl) loaderEl.style.display = 'none';
          this.loadMoreBtn.disabled = false;
        }
        
        // Переинициализируем кнопки "Читать полностью"
        this.initReadMoreButtons();
        
      } else {
        this.loadMoreBtn.style.display = 'none';
      }
      
    } catch (error) {
      console.error('Load more reviews error:', error);
      if (textEl) textEl.style.display = 'inline';
      if (loaderEl) loaderEl.style.display = 'none';
      this.loadMoreBtn.disabled = false;
      this.currentPage--;
    }
  }

  renderReviewCard(review, index) {
    const stars = Array.from({ length: 5 }, (_, i) => {
      const filled = i < review.rating;
      return `<svg width="18" height="18" viewBox="0 0 24 24" fill="${filled ? '#F59E0B' : '#E5E7EB'}">
        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/>
      </svg>`;
    }).join('');
    
    const date = new Date(review.created_at).toLocaleDateString('ru-RU', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
    
    const responseHtml = review.admin_response ? `
      <div class="review-card__response">
        <div class="review-card__response-header">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0EA5E9" stroke-width="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span>Ответ AutoTeamVologda</span>
        </div>
        <p class="review-card__response-text">${review.admin_response}</p>
      </div>
    ` : '';
    
    const readMoreHtml = review.text && review.text.length > 200 ? `
      <button class="review-card__read-more" data-action="expand">Читать полностью</button>
    ` : '';
    
    return `
      <article class="review-card" data-animate="fade-up" data-animate-delay="${(index % 6) * 80}">
        <div class="review-card__header">
          <div class="review-card__avatar">
            ${review.customer_name.charAt(0).toUpperCase()}
          </div>
          <svg class="review-card__quote" width="32" height="32" viewBox="0 0 24 24" fill="#E5E7EB">
            <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z"/>
          </svg>
        </div>
        
        <div class="review-card__stars">${stars}</div>
        
        <div class="review-card__text-wrapper">
          <p class="review-card__text">${review.text}</p>
          ${readMoreHtml}
        </div>
        
        ${responseHtml}
        
        <div class="review-card__footer">
          <div class="review-card__author">
            <div class="review-card__author-name">${review.customer_name}</div>
            ${review.service_type ? `<span class="review-card__service">${review.service_type}</span>` : ''}
          </div>
          <div class="review-card__date">${date}</div>
        </div>
      </article>
    `;
  }
}

// Функция инициализации
export function initReviewManager() {
  new ReviewManager();
}