// frontend/src/admin.js

import './styles/admin.scss';

document.addEventListener('DOMContentLoaded', () => {
  console.log('🔧 ATV Admin Panel initialized');
  
  // Мобильное меню (Sidebar)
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
// ГАЛЕРЕЯ - DRAG & DROP И ПРЕДПРОСМОТР (ДВА ОТДЕЛЬНЫХ ПОЛЯ)
// ============================================

(// ============================================
// ГАЛЕРЕЯ - DRAG & DROP И ПРЕДПРОСМОТР (ДВА ОТДЕЛЬНЫХ ПОЛЯ)
// ============================================

// ============================================
// ГАЛЕРЕЯ - DRAG & DROP И ПРЕДПРОСМОТР (ДВА ОТДЕЛЬНЫХ ПОЛЯ)
// ============================================

(function initGalleryUpload() {
  // Инициализируем оба поля: before и after
  ['before', 'after'].forEach(type => {
    const uploadZone = document.querySelector(`[data-upload-zone="${type}"]`);
    const uploadInput = document.querySelector(`[data-upload-input="${type}"]`);
    const previewContainer = document.querySelector(`[data-upload-preview="${type}"]`);
    
    if (!uploadZone || !uploadInput || !previewContainer) {
      console.warn(`Upload zone for "${type}" not found`);
      return;
    }
    
    let selectedFile = null;
    let isChoosingFile = false; // Флаг для предотвращения двойного вызова
    
    console.log(`✅ Upload zone "${type}" initialized`);
    
    // ==========================================
    // DRAG & DROP
    // ==========================================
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
    
    // ==========================================
    // КЛИК ПО ЗОНЕ (ГЛАВНОЕ ИСПРАВЛЕНИЕ!)
    // ==========================================
    uploadZone.addEventListener('click', (e) => {
      console.log(`Click on ${type} zone`, { 
        target: e.target.tagName, 
        class: e.target.className 
      });
      
      // Игнорируем клики по интерактивным элементам
      if (e.target.closest('.preview-item__remove')) {
        console.log('Click on remove button - ignored');
        return;
      }
      
      // Если сейчас уже идёт выбор файла - не вызываем снова
      if (isChoosingFile) {
        console.log('Already choosing file - ignored');
        return;
      }
      
      e.preventDefault();
      e.stopPropagation();
      
      // Вызываем клик по input программно
      isChoosingFile = true;
      
      try {
        uploadInput.value = ''; // Очищаем для возможности повторного выбора того же файла
        uploadInput.click();
        console.log(`Triggered file input for ${type}`);
      } catch (error) {
        console.error('Failed to trigger file input:', error);
      }
      
      // Сбрасываем флаг через небольшую задержку
      setTimeout(() => {
        isChoosingFile = false;
      }, 500);
    });
    
    // ==========================================
    // ВЫБОР ФАЙЛА ЧЕРЕЗ INPUT
    // ==========================================
    uploadInput.addEventListener('change', (e) => {
      const files = Array.from(e.target.files);
      console.log(`File selected for ${type}:`, files.length);
      
      if (files.length > 0) {
        selectedFile = files[0];
        renderPreview();
      }
      
      // Сбрасываем флаг выбора
      isChoosingFile = false;
    });
    
    // ==========================================
    // РЕНДЕР ПРЕВЬЮ
    // ==========================================
    function renderPreview() {
      // Сохраняем existing элементы
      const existingItems = Array.from(previewContainer.querySelectorAll('.preview-item--existing'));
      previewContainer.innerHTML = '';
      
      // Восстанавливаем existing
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
        
        // Обработчик удаления
        previewItem.querySelector('.preview-item__remove').addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          selectedFile = null;
          uploadInput.value = '';
          renderPreview();
        });
      };
      
      reader.readAsDataURL(selectedFile);
      
      // Обновляем input для отправки на сервер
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
})())
    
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
    
    // Проверка названия
    if (!title.value.trim()) {
      title.classList.add('is-error');
      showError(title, 'Название работы обязательно');
      hasErrors = true;
    } else {
      title.classList.remove('is-error');
      clearError(title);
    }
    
    // Проверка наличия хотя бы одного фото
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
// УДАЛЕНИЕ РАБОТ С ПОДТВЕРЖДЕНИЕМ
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
  // ОБРАБОТКА ФОРМ В ТАБЛИЦЕ ЗАЯВОК (Без inline JS для соблюдения CSP)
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
  const deleteForms = document.querySelectorAll('.admin-delete-form[data-booking-id]');
  deleteForms.forEach(form => {
    form.addEventListener('submit', (e) => {
      const bookingId = form.dataset.bookingId;
      if (!confirm(`Вы уверены, что хотите удалить заявку #${bookingId}? Это действие нельзя отменить.`)) {
        e.preventDefault(); // Отменяем отправку формы, если пользователь нажал "Отмена"
      }
    });
  });

  // 3. Подтверждение удаления услуги (на странице /admin/services)
  const deleteServiceForms = document.querySelectorAll('.admin-delete-form[data-service-id]');
  deleteServiceForms.forEach(form => {
    form.addEventListener('submit', (e) => {
      if (!confirm('Вы уверены, что хотите удалить эту услугу?')) {
        e.preventDefault();
      }
    });
  });
});