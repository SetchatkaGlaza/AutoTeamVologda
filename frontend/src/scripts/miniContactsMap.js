// frontend/src/scripts/miniContactsMap.js

/**
 * Модуль мини-карты контактов
 * 
 * Реализует:
 * - Lazy-загрузку Яндекс.Карт (через IntersectionObserver)
 * - Кастомный маркер с логотипом ATV
 * - Динамический статус "Открыто/Закрыто"
 */

export class MiniContactsMap {
  constructor() {
    this.mapContainer = document.getElementById('miniContactsMap');
    this.statusElement = document.getElementById('workStatus');
    this.map = null;
    this.isInitialized = false;
    
    this.init();
  }

  init() {
    if (!this.mapContainer) return;
    
    // Обновляем статус работы
    this.updateWorkStatus();
    
    // Lazy-загрузка карты через IntersectionObserver
    this.observeMapVisibility();
  }

  // ============================================
  // ДИНАМИЧЕСКИЙ СТАТУС РАБОТЫ
  // ============================================
  
  updateWorkStatus() {
    if (!this.statusElement) return;
    
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const currentTime = hours * 60 + minutes; // минуты с полуночи
    
    // Режим работы: 09:00 - 21:00
    const openTime = 9 * 60; // 540 минут
    const closeTime = 21 * 60; // 1260 минут
    
    const isOpen = currentTime >= openTime && currentTime < closeTime;
    
    const dotElement = this.statusElement.querySelector('.mini-contacts-section__status-dot');
    const textElement = this.statusElement.querySelector('.mini-contacts-section__status-text');
    
    if (isOpen) {
      if (dotElement) dotElement.classList.remove('is-closed');
      if (textElement) textElement.textContent = 'Сейчас открыто. Ждём вас до 21:00';
    } else {
      if (dotElement) dotElement.classList.add('is-closed');
      if (textElement) textElement.textContent = 'Сейчас закрыто. Откроемся в 09:00';
    }
  }

  // ============================================
  // LAZY-ЗАГРУЗКА КАРТЫ
  // ============================================
  
  observeMapVisibility() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !this.isInitialized) {
          this.loadYandexMaps();
          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '200px', // Начинаем загрузку за 200px до появления
    });
    
    observer.observe(this.mapContainer);
  }

  loadYandexMaps() {
    // Проверяем, есть ли API-ключ в настройках
    // Если нет — используем iframe fallback
    const apiKey = window.yandexMapsApiKey || '';
    
    if (!apiKey) {
      this.showIframeFallback();
      return;
    }
    
    // Динамически загружаем скрипт Яндекс.Карт
    const script = document.createElement('script');
    script.src = `https://api-maps.yandex.ru/2.1/?apikey=${apiKey}&lang=ru_RU`;
    script.async = true;
    
    script.onload = () => {
      ymaps.ready(() => {
        this.initMap();
      });
    };
    
    script.onerror = () => {
      console.warn('Failed to load Yandex Maps API, showing iframe fallback');
      this.showIframeFallback();
    };
    
    document.head.appendChild(script);
  }

  initMap() {
    if (this.isInitialized) return;
    
    // Получаем координаты из data-атрибутов или используем значения по умолчанию
    const lat = parseFloat(this.mapContainer.dataset.lat) || 59.2239;
    const lng = parseFloat(this.mapContainer.dataset.lng) || 39.8847;
    
    // Создаем карту
    this.map = new ymaps.Map(this.mapContainer, {
      center: [lat, lng],
      zoom: 16,
      controls: ['zoomControl', 'geolocationControl'],
    });
    
    // Отключаем лишние элементы интерфейса
    this.map.behaviors.disable('scrollZoom');
    
    // Создаем кастомный маркер
    const placemark = new ymaps.Placemark(
      [lat, lng],
      {
        hintContent: 'AutoTeamVologda',
        balloonContent: `
          <div style="padding: 12px; font-family: 'Manrope', sans-serif;">
            <strong style="font-size: 16px; color: #111111;">AutoTeamVologda</strong>
            <p style="margin: 8px 0; color: #6B7280; font-size: 14px;">
              Профессиональный ремонт автомобилей
            </p>
            <a href="tel:+79997909091" style="color: #0EA5E9; text-decoration: none; font-weight: 600;">
              +7 (999) 790-90-91
            </a>
          </div>
        `,
      },
      {
        iconLayout: 'default#imageWithContent',
        iconImageHref: '', // Пустая строка, используем custom layout
        iconImageSize: [48, 48],
        iconImageOffset: [-24, -48],
        iconContentOffset: [0, 0],
        iconLayout: ymaps.templateLayoutFactory.createClass(
          `<div style="
            width: 48px;
            height: 48px;
            background: #111111;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #FFFFFF;
            font-family: 'Sora', sans-serif;
            font-weight: 700;
            font-size: 16px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            position: relative;
          ">
            ATV
            <div style="
              position: absolute;
              bottom: -8px;
              left: 50%;
              transform: translateX(-50%);
              width: 0;
              height: 0;
              border-left: 8px solid transparent;
              border-right: 8px solid transparent;
              border-top: 8px solid #111111;
            "></div>
          </div>`
        ),
      }
    );
    
    this.map.geoObjects.add(placemark);
    
    // Добавляем пульсирующий круг под маркером
    const circle = new ymaps.Circle(
      [[lat, lng], 50],
      {},
      {
        fillColor: 'rgba(14, 165, 233, 0.2)',
        strokeColor: 'rgba(14, 165, 233, 0.5)',
        strokeWidth: 2,
        borderRadius: '50%',
      }
    );
    this.map.geoObjects.add(circle);
    
    this.isInitialized = true;
  }

  // ============================================
  // FALLBACK: IFRAME С КАРТОЙ
  // ============================================
  
  showIframeFallback() {
    const lat = this.mapContainer.dataset.lat || 59.2239;
    const lng = this.mapContainer.dataset.lng || 39.8847;
    
    this.mapContainer.innerHTML = `
      <iframe 
        src="https://yandex.ru/map-widget/v1/?ll=${lng}%2C${lat}&z=16&pt=${lng},${lat},pm2rdm"
        width="100%"
        height="100%"
        frameborder="0"
        style="border: 0; border-radius: 0;"
        allowfullscreen
        loading="lazy"
      ></iframe>
    `;
    
    this.isInitialized = true;
  }
}

// Функция инициализации
export function initMiniContactsMap() {
  new MiniContactsMap();
}