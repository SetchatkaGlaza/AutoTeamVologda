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
    
    // Закрытие при изменении размера окна
    window.addEventListener('resize', () => {
      if (window.innerWidth > 768) {
        sidebar.classList.remove('is-open');
        overlay.classList.remove('is-open');
      }
    });
  }
});