// frontend/src/scripts/serviceTabs.js

/**
 * Модуль переключения табов на странице детальной услуги
 * 
 * Реализует:
 * - Переключение активного состояния кнопок табов
 * - Плавное появление/исчезновение контента табов
 * - Поддержку клавиатурной навигации (Accessibility)
 */

export function initServiceTabs() {
  const tabsContainer = document.querySelector('.service-tabs');
  
  if (!tabsContainer) {
    return;
  }

  const tabButtons = tabsContainer.querySelectorAll('.service-tabs__btn');
  const tabPanes = tabsContainer.querySelectorAll('.service-tabs__pane');

  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const targetTabId = button.getAttribute('data-tab');
      
      // 1. Убираем активный класс со всех кнопок
      tabButtons.forEach(btn => {
        btn.classList.remove('is-active');
        btn.setAttribute('aria-selected', 'false');
      });
      
      // 2. Добавляем активный класс нажатой кнопке
      button.classList.add('is-active');
      button.setAttribute('aria-selected', 'true');
      
      // 3. Скрываем все панели контента
      tabPanes.forEach(pane => {
        pane.classList.remove('is-active');
        pane.setAttribute('hidden', 'true');
      });
      
      // 4. Показываем целевую панель контента
      const targetPane = tabsContainer.querySelector(`.service-tabs__pane[data-pane="${targetTabId}"]`);
      if (targetPane) {
        targetPane.classList.add('is-active');
        targetPane.removeAttribute('hidden');
      }
    });
    
    // Поддержка клавиатуры (Accessibility)
        button.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        button.click();
      }
    });
  });
}