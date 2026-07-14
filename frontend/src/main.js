// frontend/src/main.js

// ============================================
// ГЛАВНЫЙ ФАЙЛ JAVASCRIPT
// ============================================

// Импорт стилей
import './styles/main.scss';

// Импорт модулей
import { initHeader } from './scripts/header.js';
import { initMobileMenu } from './scripts/mobileMenu.js';
import { initScrollAnimations } from './scripts/scrollAnimations.js';
import { initSmoothScroll } from './scripts/smoothScroll.js';

// Инициализация при загрузке DOM
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 AutoTeamVologda Frontend initialized');
  console.log('📦 Modules: Header, MobileMenu, ScrollAnimations, SmoothScroll');
  
  // Запуск всех модулей
  initHeader();
  initMobileMenu();
  initScrollAnimations();
  initSmoothScroll();
});