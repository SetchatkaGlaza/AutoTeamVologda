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