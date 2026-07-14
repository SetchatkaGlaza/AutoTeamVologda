// ============================================
// ГЛАВНЫЙ ФАЙЛ JAVASCRIPT
// ============================================

// Импорт стилей
import './styles/main.scss';

// Импорт модулей
import { initHeader } from './scripts/header.js';

// Инициализация при загрузке DOM
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 AutoTeamVologda Frontend initialized');
  
  // Запуск модулей
  initHeader();
});