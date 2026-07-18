// frontend/src/scripts/galleryManager.js

/**
 * Модуль управления галереей
 * 
 * Реализует:
 * - AJAX-подгрузку работ по кнопке "Показать еще"
 * - Обновление URL при смене фильтра (без перезагрузки, с pushState)
 * - Плавное появление новых элементов
 */

export function initGalleryManager() {
  const loadMoreBtn = document.getElementById('galleryLoadMoreBtn');
  const masonryContainer = document.getElementById('galleryMasonry');
  
  if (!loadMoreBtn || !masonryContainer) {
    return;
  }

  let currentPage = parseInt(loadMoreBtn.dataset.page || 1);
  let currentCategory = loadMoreBtn.dataset.category || '';
  let isLoading = false;

  loadMoreBtn.addEventListener('click', async () => {
    if (isLoading) return;
    
    isLoading = true;
    currentPage++;
    
    // UI: показываем лоадер
    const textEl = loadMoreBtn.querySelector('.gallery-load-more__text');
    const loaderEl = loadMoreBtn.querySelector('.gallery-load-more__loader');
    
    if (textEl) textEl.style.display = 'none';
    if (loaderEl) loaderEl.style.display = 'flex';
    loadMoreBtn.disabled = true;

    try {
      // Формируем URL для AJAX-запроса
      const url = new URL(window.location.href);
      url.searchParams.set('page', currentPage);
      if (currentCategory) {
        url.searchParams.set('category', currentCategory);
      } else {
        url.searchParams.delete('category');
      }

      const response = await fetch(url.toString(), {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const data = await response.json();

      if (data.success && data.works && data.works.length > 0) {
        // Рендерим новые карточки
        const newItemsHtml = data.works.map((work, index) => renderGalleryItem(work, index)).join('');
        
        // Добавляем в DOM
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = newItemsHtml;
        
        // Добавляем элементы по одному для анимации
        Array.from(tempDiv.children).forEach((child, i) => {
          child.style.opacity = '0';
          child.style.transform = 'translateY(20px)';
          masonryContainer.appendChild(child);
          
          // Триггерим анимацию появления
          setTimeout(() => {
            child.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
            child.style.opacity = '1';
            child.style.transform = 'translateY(0)';
          }, i * 50);
        });

        // Обновляем состояние кнопки
        if (!data.pagination.hasNext) {
          loadMoreBtn.style.display = 'none';
        } else {
          if (textEl) textEl.style.display = 'inline';
          if (loaderEl) loaderEl.style.display = 'none';
          loadMoreBtn.disabled = false;
        }
      } else {
        // Если работ больше нет, скрываем кнопку
        loadMoreBtn.style.display = 'none';
      }

    } catch (error) {
      console.error('Gallery load more error:', error);
      // В случае ошибки возвращаем кнопку в исходное состояние
      if (textEl) textEl.style.display = 'inline';
      if (loaderEl) loaderEl.style.display = 'none';
      loadMoreBtn.disabled = false;
      currentPage--; // Откатываем страницу
    } finally {
      isLoading = false;
    }
  });

  // ============================================
  // ОБРАБОТКА КЛИКОВ ПО ФИЛЬТРАМ (SPA-поведение)
  // ============================================
  
  const filterBtns = document.querySelectorAll('.gallery-filters__btn');
  
  filterBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      
      const category = btn.dataset.category;
      const url = new URL(window.location.href);
      
      if (category) {
        url.searchParams.set('category', category);
      } else {
        url.searchParams.delete('category');
      }
      url.searchParams.set('page', 1); // Сбрасываем на первую страницу
      
      // Обновляем URL без перезагрузки
      window.history.pushState({ category, page: 1 }, '', url.toString());
      
      // Обновляем активный класс
      filterBtns.forEach(b => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      
      // Загружаем новые данные
      await loadGalleryData(category, 1);
    });
  });

  // Обработка кнопок "Назад/Вперед" в браузере
  window.addEventListener('popstate', async (e) => {
    const url = new URL(window.location.href);
    const category = url.searchParams.get('category') || '';
    const page = parseInt(url.searchParams.get('page')) || 1;
    
    // Обновляем активный класс фильтра
    filterBtns.forEach(b => {
      if (b.dataset.category === category) {
        b.classList.add('is-active');
      } else {
        b.classList.remove('is-active');
      }
    });
    
    await loadGalleryData(category, page);
  });

  // ============================================
  // ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
  // ============================================
  
  async function loadGalleryData(category, page) {
    const url = new URL(window.location.href);
    url.searchParams.set('page', page);
    if (category) {
      url.searchParams.set('category', category);
    } else {
      url.searchParams.delete('category');
    }

    try {
      const response = await fetch(url.toString(), {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          'Accept': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Network error');

      const data = await response.json();

      if (data.success) {
        // Очищаем текущий контент
        masonryContainer.innerHTML = '';
        
        if (data.works && data.works.length > 0) {
          const newItemsHtml = data.works.map((work, index) => renderGalleryItem(work, index)).join('');
          masonryContainer.innerHTML = newItemsHtml;
          
          // Обновляем кнопку "Показать еще"
          if (data.pagination.hasNext) {
            loadMoreBtn.style.display = 'inline-flex';
            loadMoreBtn.disabled = false;
            currentPage = page;
            currentCategory = category;
            
            const textEl = loadMoreBtn.querySelector('.gallery-load-more__text');
            const loaderEl = loadMoreBtn.querySelector('.gallery-load-more__loader');
            if (textEl) textEl.style.display = 'inline';
            if (loaderEl) loaderEl.style.display = 'none';
          } else {
            loadMoreBtn.style.display = 'none';
          }
        } else {
          // Пустое состояние
          masonryContainer.innerHTML = `
            <div class="gallery-masonry__empty">
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
              <h3>Работы не найдены</h3>
              <p>В этой категории пока нет опубликованных работ.</p>
            </div>
          `;
          loadMoreBtn.style.display = 'none';
        }
        
        // Прокручиваем к началу галереи
        document.querySelector('.gallery-page-content').scrollIntoView({ behavior: 'smooth' });
      }
    } catch (error) {
      console.error('Gallery filter error:', error);
    }
  }

  function renderGalleryItem(work, index) {
    // Определяем URL изображения
    let imgUrl = '';
    let hasImage = false;
    
    if (work.images && work.images.after && work.images.after.length > 0) {
      imgUrl = work.images.after[0].file_path_thumb || work.images.after[0].file_path;
      hasImage = true;
    } else if (work.images && work.images.before && work.images.before.length > 0) {
      imgUrl = work.images.before[0].file_path_thumb || work.images.before[0].file_path;
      hasImage = true;
    }

    const carInfo = (work.car_brand || work.car_model) ? `${work.car_brand || ''} ${work.car_model || ''}`.trim() : '';
    const durationInfo = work.work_duration_days ? `${work.work_duration_days} дн.` : '';
    const metaInfo = [carInfo, durationInfo].filter(Boolean).join(' • ');

    if (hasImage) {
      return `
        <a href="/gallery/${work.slug}" class="gallery-masonry__item" style="animation: fadeUp 0.4s ease ${index * 50}ms both;">
          <div class="gallery-masonry__image">
            <img src="${imgUrl}" alt="${work.title}" loading="lazy">
            <div class="gallery-masonry__overlay">
              <div class="gallery-masonry__overlay-content">
                <h3 class="gallery-masonry__title">${work.title}</h3>
                ${work.category_name ? `<span class="gallery-masonry__category">${work.category_name}</span>` : ''}
              </div>
              <div class="gallery-masonry__icon">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="11" cy="11" r="8"/>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  <line x1="11" y1="8" x2="11" y2="14"/>
                  <line x1="8" y1="11" x2="14" y2="11"/>
                </svg>
              </div>
            </div>
          </div>
          <div class="gallery-masonry__meta">
            <h3 class="gallery-masonry__meta-title">${work.title}</h3>
            ${metaInfo ? `<div class="gallery-masonry__meta-info"><span>${metaInfo}</span></div>` : ''}
          </div>
        </a>
      `;
    } else {
      return `
        <a href="/gallery/${work.slug}" class="gallery-masonry__item" style="animation: fadeUp 0.4s ease ${index * 50}ms both;">
          <div class="gallery-masonry__image">
            <div class="gallery-masonry__placeholder">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                <circle cx="8.5" cy="8.5" r="1.5"/>
                <polyline points="21 15 16 10 5 21"/>
              </svg>
            </div>
          </div>
          <div class="gallery-masonry__meta">
            <h3 class="gallery-masonry__meta-title">${work.title}</h3>
          </div>
        </a>
      `;
    }
  }
}