// frontend/src/scripts/configurator.js

/**
 * Модуль интерактивного конфигуратора стоимости
 * 
 * Функционал:
 * - Клик по зонам SVG автомобиля
 * - Подсветка выбранных элементов
 * - Динамическое обновление панели расчёта
 * - Анимация добавления/удаления элементов
 * - Пересчёт итоговой суммы
 */

export class CarConfigurator {
  constructor() {
    this.selectedElements = new Map(); // ID -> { name, price, element }
    this.total = 0;
    this.domElements = {};
    
    this.init();
  }

  init() {
    this.cacheDom();
    this.bindEvents();
    this.updateUI();
  }

  cacheDom() {
    this.domElements = {
      zones: document.querySelectorAll('.configurator-zone'),
      list: document.getElementById('selectedList'),
      emptyState: document.getElementById('emptyState'),
      count: document.getElementById('selectedCount'),
      total: document.getElementById('totalPrice'),
      cta: document.getElementById('bookingCta'),
    };
  }

  bindEvents() {
    // Клики по зонам SVG
    this.domElements.zones.forEach(zone => {
      zone.addEventListener('click', (e) => {
        e.preventDefault();
        this.toggleZone(zone);
      });

      // Hover эффект (подсветка при наведении)
      zone.addEventListener('mouseenter', () => {
        if (!zone.classList.contains('is-selected')) {
          zone.style.filter = 'drop-shadow(0 0 8px rgba(14, 165, 233, 0.3))';
        }
      });

      zone.addEventListener('mouseleave', () => {
        if (!zone.classList.contains('is-selected')) {
          zone.style.filter = 'none';
        }
      });
    });
  }

  toggleZone(zone) {
    const id = zone.dataset.id;
    const name = zone.dataset.name;
    const price = parseInt(zone.dataset.price);

    if (this.selectedElements.has(id)) {
      // Удаляем элемент
      this.selectedElements.delete(id);
      zone.classList.remove('is-selected');
      zone.style.filter = 'none';
    } else {
      // Добавляем элемент
      this.selectedElements.set(id, { name, price, element: zone });
      zone.classList.add('is-selected');
    }

    this.calculateTotal();
    this.updateUI();
  }

  calculateTotal() {
    this.total = 0;
    this.selectedElements.forEach(item => {
      this.total += item.price;
    });
  }

  updateUI() {
    this.updateCount();
    this.updateList();
    this.updateTotal();
    this.updateCta();
  }

  updateCount() {
    const count = this.selectedElements.size;
    this.domElements.count.textContent = count;
  }

  updateList() {
    const list = this.domElements.list;
    const emptyState = this.domElements.emptyState;

    // Очищаем список (кроме empty state)
    const items = list.querySelectorAll('.configurator-panel__item');
    items.forEach(item => item.remove());

    if (this.selectedElements.size === 0) {
      // Показываем пустое состояние
      emptyState.style.display = 'flex';
    } else {
      // Скрываем пустое состояние
      emptyState.style.display = 'none';

      // Добавляем элементы
      this.selectedElements.forEach((item, id) => {
        const itemEl = this.createItemElement(id, item);
        list.appendChild(itemEl);
      });
    }
  }

  createItemElement(id, item) {
    const el = document.createElement('div');
    el.className = 'configurator-panel__item';
    el.dataset.id = id;

    el.innerHTML = `
      <span class="configurator-panel__item-name">${item.name}</span>
      <div style="display: flex; align-items: center;">
        <span class="configurator-panel__item-price">${this.formatPrice(item.price)}</span>
        <button class="configurator-panel__item-remove" aria-label="Удалить">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
    `;

    // Обработчик удаления
    const removeBtn = el.querySelector('.configurator-panel__item-remove');
    removeBtn.addEventListener('click', () => {
      this.removeElement(id);
    });

    return el;
  }

  removeElement(id) {
    const item = this.selectedElements.get(id);
    if (item) {
      item.element.classList.remove('is-selected');
      item.element.style.filter = 'none';
      this.selectedElements.delete(id);
      this.calculateTotal();
      this.updateUI();
    }
  }

  updateTotal() {
    const totalEl = this.domElements.total;
    const formattedPrice = this.formatPrice(this.total);
    
    // Анимация обновления
    totalEl.classList.add('is-updating');
    
    setTimeout(() => {
      totalEl.textContent = formattedPrice;
      totalEl.classList.remove('is-updating');
    }, 150);
  }

  updateCta() {
    const cta = this.domElements.cta;
    
    if (this.selectedElements.size === 0) {
      cta.style.opacity = '0.5';
      cta.style.pointerEvents = 'none';
    } else {
      cta.style.opacity = '1';
      cta.style.pointerEvents = 'auto';
    }
  }

  formatPrice(price) {
    return new Intl.NumberFormat('ru-RU', {
      style: 'currency',
      currency: 'RUB',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  }
}

// Функция инициализации
export function initConfigurator() {
  const configuratorSection = document.getElementById('configurator');
  
  if (configuratorSection) {
    new CarConfigurator();
  }
}