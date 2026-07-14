// frontend/src/scripts/preloader.js

/**
 * Модуль Preloader с анимацией "сварки"
 * 
 * Реализует:
 * - Canvas-частицы (искры), вылетающие из точки "сварки"
 * - Физику: гравитация, случайная скорость, затухание
 * - Минимальное время показа (чтобы не мелькало)
 * - Плавное исчезновение после загрузки
 */

export function initPreloader() {
  const preloader = document.getElementById('preloader');
  const canvas = document.getElementById('preloaderCanvas');
  
  if (!preloader || !canvas) {
    return;
  }

  // Уважение к prefers-reduced-motion
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
  if (prefersReducedMotion) {
    // Если анимации отключены — просто скрываем preloader через 1 секунду
    setTimeout(() => {
      preloader.classList.add('is-hidden');
      document.body.style.overflow = '';
    }, 1000);
    return;
  }

  // ============================================
  // НАСТРОЙКА CANVAS
  // ============================================
  
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  
  // Устанавливаем размер canvas с учётом DPR (для чёткости на retina)
  const resizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
  };
  
  resizeCanvas();

  // ============================================
  // КЛАСС ЧАСТИЦЫ (ИСКРЫ)
  // ============================================
  
  class Spark {
    constructor() {
      this.reset();
    }

    reset() {
      // Точка "сварки" — центр canvas
      const rect = canvas.getBoundingClientRect();
      this.x = rect.width / 2;
      this.y = rect.height / 2;
      
      // Случайное направление вылета (вверх и в стороны)
      const angle = (Math.random() * Math.PI) - Math.PI; // от -π до 0 (верхняя полусфера)
      const speed = Math.random() * 3 + 2; // скорость 2-5
      
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      
      // Размер и время жизни
      this.size = Math.random() * 2 + 1; // 1-3px
      this.life = 1; // 1 = полная яркость, 0 = исчезла
      this.decay = Math.random() * 0.02 + 0.01; // скорость затухания
      
      // Цвет искры (оранжевый/жёлтый/белый)
      const colors = [
        { r: 255, g: 200, b: 50 },   // жёлтый
        { r: 255, g: 150, b: 30 },   // оранжевый
        { r: 255, g: 255, b: 200 },  // белый
        { r: 255, g: 100, b: 0 },    // красный
      ];
      this.color = colors[Math.floor(Math.random() * colors.length)];
      
      // Гравитация
      this.gravity = 0.15;
    }

    update() {
      this.x += this.vx;
      this.vy += this.gravity; // Гравитация тянет вниз
      this.y += this.vy;
      
      this.life -= this.decay;
      
      if (this.life <= 0) {
        this.reset();
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${this.life})`;
      ctx.shadowBlur = 8;
      ctx.shadowColor = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${this.life})`;
      ctx.fill();
    }
  }

  // ============================================
  // СОЗДАНИЕ ЧАСТИЦ
  // ============================================
  
  const sparks = [];
  const SPARK_COUNT = 40; // Количество одновременных искр
  
  for (let i = 0; i < SPARK_COUNT; i++) {
    sparks.push(new Spark());
  }

  // ============================================
  // АНИМАЦИОННЫЙ ЦИКЛ
  // ============================================
  
  let animationId;
  let isAnimating = true;

  const animate = () => {
    if (!isAnimating) return;
    
    // Очищаем canvas
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
    
    // Обновляем и рисуем каждую искру
    sparks.forEach(spark => {
      spark.update();
      spark.draw();
    });
    
    animationId = requestAnimationFrame(animate);
  };

  animate();

  // ============================================
  // СКРЫТИЕ PRELOADER
  // ============================================
  
  const MIN_DISPLAY_TIME = 1800; // Минимум 1.8 секунды показа
  const startTime = Date.now();

  const hidePreloader = () => {
    const elapsed = Date.now() - startTime;
    const remainingTime = Math.max(0, MIN_DISPLAY_TIME - elapsed);
    
    setTimeout(() => {
      // Запускаем анимацию исчезновения
      preloader.classList.add('is-hidden');
      
      // Останавливаем анимацию Canvas
      isAnimating = false;
      cancelAnimationFrame(animationId);
      
      // Разблокируем скролл
      document.body.style.overflow = '';
      
      // Удаляем preloader из DOM после завершения анимации (600ms)
      setTimeout(() => {
        preloader.remove();
      }, 600);
    }, remainingTime);
  };

  // Блокируем скролл во время показа preloader
  document.body.style.overflow = 'hidden';

  // Ждём полной загрузки страницы (все ресурсы: изображения, шрифты)
  if (document.readyState === 'complete') {
    hidePreloader();
  } else {
    window.addEventListener('load', hidePreloader);
  }

  // Fallback: если что-то пошло не так, скрываем через 5 секунд
  setTimeout(hidePreloader, 5000);

  // ============================================
  // ОБРАБОТКА RESIZE
  // ============================================
  
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resizeCanvas();
    }, 150);
  });
}