import './styles/admin.scss';

document.addEventListener('DOMContentLoaded', () => {
  console.log('🔧 ATV Admin Panel initialized');
  
  // ============================================
  // МОБИЛЬНОЕ МЕНЮ (SIDEBAR)
  // ============================================
  const burger = document.getElementById('adminBurger');
  const sidebar = document.getElementById('adminSidebar');
  const overlay = document.getElementById('adminSidebarOverlay');
  
  if (burger && sidebar && overlay) {
    const toggleSidebar = () => {
      sidebar.classList.toggle('is-open');
      overlay.classList.toggle('is-open');
    };
    
    burger.addEventListener('click', toggleSidebar);
    overlay.addEventListener('click', toggleSidebar);
    
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) {
        sidebar.classList.remove('is-open');
        overlay.classList.remove('is-open');
      }
    });
  }

  // ============================================
  // ГАЛЕРЕЯ - DRAG & DROP И ПРЕДПРОСМОТР
  // ============================================
  (function initGalleryUpload() {
    ['before', 'after'].forEach(type => {
      const uploadZone = document.querySelector(`[data-upload-zone="${type}"]`);
      const uploadInput = document.querySelector(`[data-upload-input="${type}"]`);
      const previewContainer = document.querySelector(`[data-upload-preview="${type}"]`);
      
      if (!uploadZone || !uploadInput || !previewContainer) return;
      
      let selectedFile = null;
      let isChoosingFile = false;
      
      // Drag & Drop
      uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        uploadZone.classList.add('dragover');
      });
      
      uploadZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        uploadZone.classList.remove('dragover');
      });
      
      uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        uploadZone.classList.remove('dragover');
        
        const files = Array.from(e.dataTransfer.files).filter(file => 
          file.type.startsWith('image/')
        );
        
        if (files.length > 0) {
          selectedFile = files[0];
          renderPreview();
        }
      });
      
      // Клик по зоне
      uploadZone.addEventListener('click', (e) => {
        if (e.target.closest('.preview-item__remove')) return;
        if (isChoosingFile) return;
        
        e.preventDefault();
        e.stopPropagation();
        
        isChoosingFile = true;
        
        try {
          uploadInput.value = '';
          uploadInput.click();
        } catch (error) {
          console.error('Failed to trigger file input:', error);
        }
        
        setTimeout(() => {
          isChoosingFile = false;
        }, 500);
      });
      
      // Выбор файла
      uploadInput.addEventListener('change', (e) => {
        const files = Array.from(e.target.files);
        if (files.length > 0) {
          selectedFile = files[0];
          renderPreview();
        }
        isChoosingFile = false;
      });
      
      // Рендер превью
      function renderPreview() {
        const existingItems = Array.from(previewContainer.querySelectorAll('.preview-item--existing'));
        previewContainer.innerHTML = '';
        
        existingItems.forEach(item => previewContainer.appendChild(item));
        
        if (!selectedFile) return;
        
        const reader = new FileReader();
        
        reader.onload = (e) => {
          const previewItem = document.createElement('div');
          previewItem.className = 'preview-item';
          
          previewItem.innerHTML = `
            <img src="${e.target.result}" alt="${selectedFile.name}">
            <button type="button" class="preview-item__remove" title="Удалить">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
            <div class="preview-item__info">
              <span class="preview-item__name">${selectedFile.name}</span>
              <span class="preview-item__size">${formatFileSize(selectedFile.size)}</span>
            </div>
          `;
          
          previewContainer.appendChild(previewItem);
          
          previewItem.querySelector('.preview-item__remove').addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            selectedFile = null;
            uploadInput.value = '';
            renderPreview();
          });
        };
        
        reader.readAsDataURL(selectedFile);
        
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(selectedFile);
        uploadInput.files = dataTransfer.files;
      }
      
      function formatFileSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
      }
    });
  })();

  // ============================================
  // ОТЗЫВЫ - ПОЛНАЯ РАБОЧАЯ ЛОГИКА
  // ============================================
  (function initReviewsManagement() {
    console.log('🔧 Reviews management initialized');
    
    // TOAST УВЕДОМЛЕНИЯ
    function showToast(message, type = 'success') {
      const toast = document.getElementById('adminToast');
      if (!toast) return;
      
      toast.textContent = message;
      toast.className = `admin-toast admin-toast--${type}`;
      toast.style.display = 'block';
      toast.style.animation = 'toastSlideIn 0.3s ease';
      
      setTimeout(() => {
        toast.style.animation = 'toastSlideIn 0.3s ease reverse';
        setTimeout(() => {
          toast.style.display = 'none';
        }, 300);
      }, 3000);
    }
    
    // ПОЛУЧЕНИЕ CSRF ТОКЕНА
    function getCsrfToken() {
      const csrfInput = document.querySelector('input[name="_csrf"]');
      return csrfInput ? csrfInput.value : '';
    }
    
    // AJAX HELPER
    async function apiRequest(url, data = {}) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRF-Token': getCsrfToken()
          },
          credentials: 'same-origin',
          body: JSON.stringify(data)
        });
        
        return await response.json();
      } catch (error) {
        console.error('API request error:', error);
        return { success: false, message: 'Ошибка соединения с сервером' };
      }
    }
    
    // 1. ОДОБРЕНИЕ ОТЗЫВА
    document.querySelectorAll('[data-approve-review]').forEach(button => {
      button.addEventListener('click', async (e) => {
        const reviewId = e.currentTarget.dataset.approveReview;
        
        e.currentTarget.disabled = true;
        const originalText = e.currentTarget.innerHTML;
        e.currentTarget.innerHTML = '<span style="opacity:0.7">Обработка...</span>';
        
        const result = await apiRequest(`/admin/reviews/${reviewId}/toggle`);
        
        if (result.success) {
          showToast('Отзыв опубликован на сайте', 'success');
          setTimeout(() => window.location.reload(), 800);
        } else {
          showToast(result.message || 'Ошибка', 'error');
          e.currentTarget.disabled = false;
          e.currentTarget.innerHTML = originalText;
        }
      });
    });
    
    // 2. СКРЫТИЕ ОТЗЫВА
    document.querySelectorAll('[data-hide-review]').forEach(button => {
      button.addEventListener('click', async (e) => {
        const reviewId = e.currentTarget.dataset.hideReview;
        
        e.currentTarget.disabled = true;
        const originalText = e.currentTarget.innerHTML;
        e.currentTarget.innerHTML = '<span style="opacity:0.7">Обработка...</span>';
        
        const result = await apiRequest(`/admin/reviews/${reviewId}/toggle`);
        
        if (result.success) {
          showToast('Отзыв скрыт с сайта', 'success');
          setTimeout(() => window.location.reload(), 800);
        } else {
          showToast(result.message || 'Ошибка', 'error');
          e.currentTarget.disabled = false;
          e.currentTarget.innerHTML = originalText;
        }
      });
    });
    
    // 3. ОТКЛОНЕНИЕ ОТЗЫВА (Модальное окно)
    let currentRejectId = null;
    const rejectModal = document.getElementById('rejectModal');
    const rejectionInput = document.getElementById('rejectionReason');
    const confirmRejectBtn = document.getElementById('confirmRejectBtn');
    
    document.querySelectorAll('[data-open-reject-modal]').forEach(button => {
      button.addEventListener('click', (e) => {
        currentRejectId = e.currentTarget.dataset.openRejectModal;
        if (rejectionInput) rejectionInput.value = '';
        if (rejectModal) rejectModal.style.display = 'flex';
        setTimeout(() => rejectionInput && rejectionInput.focus(), 100);
      });
    });
    
    document.querySelectorAll('[data-close-modal]').forEach(element => {
      element.addEventListener('click', () => {
        if (rejectModal) rejectModal.style.display = 'none';
        currentRejectId = null;
      });
    });
    
    rejectModal?.querySelector('.modal__overlay')?.addEventListener('click', () => {
      if (rejectModal) rejectModal.style.display = 'none';
      currentRejectId = null;
    });
    
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && rejectModal && rejectModal.style.display === 'flex') {
        rejectModal.style.display = 'none';
        currentRejectId = null;
      }
    });
    
    confirmRejectBtn?.addEventListener('click', async () => {
      const reason = rejectionInput ? rejectionInput.value.trim() : '';
      
      if (reason.length < 5) {
        if (rejectionInput) rejectionInput.style.borderColor = '#EF4444';
        showToast('Причина должна содержать минимум 5 символов', 'error');
        return;
      }
      
      confirmRejectBtn.disabled = true;
      confirmRejectBtn.textContent = 'Отклонение...';
      
      const result = await apiRequest(`/admin/reviews/${currentRejectId}/reject`, {
        rejection_reason: reason
      });
      
      if (result.success) {
        showToast('Отзыв отклонен', 'success');
        if (rejectModal) rejectModal.style.display = 'none';
        setTimeout(() => window.location.reload(), 800);
      } else {
        showToast(result.message || 'Ошибка', 'error');
        confirmRejectBtn.disabled = false;
        confirmRejectBtn.textContent = 'Отклонить отзыв';
      }
    });
    
    // 4. ОТВЕТ НА ОТЗЫВ (Inline)
    document.querySelectorAll('[data-add-reply]').forEach(button => {
      button.addEventListener('click', (e) => {
        const reviewId = e.currentTarget.dataset.addReply;
        const form = document.querySelector(`[data-reply-form="${reviewId}"]`);
        
        if (form) {
          form.style.display = 'block';
          e.currentTarget.style.display = 'none';
          
          const input = form.querySelector(`[data-reply-input="${reviewId}"]`);
          if (input) input.focus();
        }
      });
    });
    
    document.querySelectorAll('[data-edit-reply]').forEach(button => {
      button.addEventListener('click', (e) => {
        const reviewId = e.currentTarget.dataset.editReply;
        const form = document.querySelector(`[data-reply-form="${reviewId}"]`);
        const existingReply = e.currentTarget.closest('.review-card__reply');
        const addBtn = document.querySelector(`[data-add-reply="${reviewId}"]`);
        
        if (form) {
          form.style.display = 'block';
          if (existingReply) existingReply.style.display = 'none';
          if (addBtn) addBtn.style.display = 'none';
          
          const input = form.querySelector(`[data-reply-input="${reviewId}"]`);
          if (input) input.focus();
        }
      });
    });
    
    document.querySelectorAll('[data-cancel-reply]').forEach(button => {
      button.addEventListener('click', (e) => {
        const reviewId = e.currentTarget.dataset.cancelReply;
        const form = document.querySelector(`[data-reply-form="${reviewId}"]`);
        const existingReply = document.querySelector(`[data-review-id="${reviewId}"] .review-card__reply--existing`);
        const editBtn = document.querySelector(`[data-edit-reply="${reviewId}"]`);
        
        if (form) form.style.display = 'none';
        if (existingReply) existingReply.style.display = 'block';
        if (editBtn) editBtn.style.display = 'inline-flex';
      });
    });
    
    document.querySelectorAll('[data-save-reply]').forEach(button => {
      button.addEventListener('click', async (e) => {
        const reviewId = e.currentTarget.dataset.saveReply;
        const input = document.querySelector(`[data-reply-input="${reviewId}"]`);
        const replyText = input ? input.value.trim() : '';
        
        if (replyText.length < 3) {
          showToast('Ответ должен содержать минимум 3 символа', 'error');
          if (input) input.style.borderColor = '#EF4444';
          return;
        }
        
        if (replyText.length > 1000) {
          showToast('Ответ слишком длинный (максимум 1000 символов)', 'error');
          return;
        }
        
        button.disabled = true;
        const originalText = button.textContent;
        button.textContent = 'Сохранение...';
        
        const result = await apiRequest(`/admin/reviews/${reviewId}/reply`, {
          admin_reply: replyText
        });
        
        if (result.success) {
          showToast('Ответ сохранен', 'success');
          setTimeout(() => window.location.reload(), 800);
        } else {
          showToast(result.message || 'Ошибка сохранения', 'error');
          button.disabled = false;
          button.textContent = originalText;
        }
      });
    });
    
    // 5. УДАЛЕНИЕ С ПОДТВЕРЖДЕНИЕМ
    document.querySelectorAll('.review-card__delete-form').forEach(form => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const itemTitle = form.dataset.itemTitle || 'этот отзыв';
        const confirmed = confirm(`Удалить ${itemTitle}?\n\nЭто действие нельзя отменить.`);
        
        if (confirmed) {
          form.submit();
        }
      });
    });
  })();

  // ============================================
  // КЛИЕНТСКАЯ ВАЛИДАЦИЯ ФОРМЫ ГАЛЕРЕИ
  // ============================================
  (function initGalleryFormValidation() {
    const form = document.querySelector('[data-gallery-form]');
    if (!form) return;
    
    form.addEventListener('submit', (e) => {
      const title = form.querySelector('[name="title"]');
      const beforeInput = form.querySelector('[name="image_before"]');
      const afterInput = form.querySelector('[name="image_after"]');
      const beforePreview = form.querySelector('[data-upload-preview="before"] .preview-item:not(.preview-item--existing)');
      const afterPreview = form.querySelector('[data-upload-preview="after"] .preview-item:not(.preview-item--existing)');
      const existingBefore = form.querySelector('[data-upload-preview="before"] .preview-item--existing');
      const existingAfter = form.querySelector('[data-upload-preview="after"] .preview-item--existing');
      
      let hasErrors = false;
      
      if (!title.value.trim()) {
        title.classList.add('is-error');
        showError(title, 'Название работы обязательно');
        hasErrors = true;
      } else {
        title.classList.remove('is-error');
        clearError(title);
      }
      
      const hasBefore = beforeInput.files.length > 0 || beforePreview || existingBefore;
      const hasAfter = afterInput.files.length > 0 || afterPreview || existingAfter;
      
      if (!hasBefore && !hasAfter) {
        alert('Добавьте хотя бы одно изображение (До или После)');
        hasErrors = true;
      }
      
      if (hasErrors) {
        e.preventDefault();
      }
    });
    
    function showError(input, message) {
      clearError(input);
      const error = document.createElement('span');
      error.className = 'form-error';
      error.textContent = message;
      input.parentNode.appendChild(error);
    }
    
    function clearError(input) {
      const existing = input.parentNode.querySelector('.form-error');
      if (existing) existing.remove();
    }
  })();

  // ============================================
  // ФИЛЬТР ГАЛЕРЕИ - АВТООТПРАВКА
  // ============================================
  (function initGalleryFilter() {
    const filterSelect = document.querySelector('[data-filter-select]');
    
    if (filterSelect) {
      filterSelect.addEventListener('change', (e) => {
        e.target.closest('form').submit();
      });
    }
  })();

  // ============================================
  // УДАЛЕНИЕ РАБОТ ГАЛЕРЕИ С ПОДТВЕРЖДЕНИЕМ
  // ============================================
  (function initGalleryDelete() {
    const deleteForms = document.querySelectorAll('[data-item-title]');
    
    deleteForms.forEach(form => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const itemTitle = form.dataset.itemTitle || 'эту работу';
        const confirmed = confirm(`Вы уверены, что хотите удалить "${itemTitle}"?\n\nЭто действие нельзя отменить.`);
        
        if (confirmed) {
          form.submit();
        }
      });
    });
  })();

  // ==========================================
  // ОБРАБОТКА ФОРМ В ТАБЛИЦЕ ЗАЯВОК
  // ==========================================
  
  // 1. Автоматическая отправка формы при смене статуса
  const statusSelects = document.querySelectorAll('[data-status-select]');
  statusSelects.forEach(select => {
    select.addEventListener('change', (e) => {
      const form = e.target.closest('form');
      if (form) {
        form.submit();
      }
    });
  });

  // 2. Подтверждение удаления заявки
  const deleteBookingForms = document.querySelectorAll('.admin-delete-form[data-booking-id]');
  deleteBookingForms.forEach(form => {
    form.addEventListener('submit', (e) => {
      const bookingId = form.dataset.bookingId;
      if (!confirm(`Вы уверены, что хотите удалить заявку #${bookingId}? Это действие нельзя отменить.`)) {
        e.preventDefault();
      }
    });
  });

  // 3. Подтверждение удаления услуги
  const deleteServiceForms = document.querySelectorAll('.admin-delete-form[data-service-id]');
  deleteServiceForms.forEach(form => {
    form.addEventListener('submit', (e) => {
      if (!confirm('Вы уверены, что хотите удалить эту услугу?')) {
        e.preventDefault();
      }
    });
  });
});