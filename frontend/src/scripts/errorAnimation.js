// frontend/src/scripts/errorAnimation.js

/**
 * Модуль анимации страницы 404
 * Реализует:
 * - Canvas-генератор искр, синхронизированный с анимацией SVG
 * - Интерактивность при наведении на SVG
 */

export class Error404Animation {
  constructor() {
    this.canvas = document.getElementById('sparkCanvas');
    if (!this.canvas) return;
    
    this.ctx = this.canvas.getContext('2d');
    this.sparks = [];
    this.isAnimating = true;
    this.animationFrame = null;
    
    this.resize();
    window.addEventListener('resize', () => this.resize());
    
    this.initSparks();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  initSparks() {
    // Создаем искры только в первые 3 секунды (время анимации сварки)
    const duration = 3000;
    const startTime = Date.now();
    
    const createSpark = () => {
      if (Date.now() - startTime > duration) {
        this.isAnimating = false;
        return;
      }
      
      // Эмуляция координат "кончика сварки" (упрощенно по центру экрана для эффекта)
      // В идеале можно привязать к getPointAtLength SVG пути
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2 - 50;
      
      // Создаем 2-3 искры за кадр
      for (let i = 0; i < 3; i++) {
        this.sparks.push({
          x: centerX + (Math.random() - 0.5) * 100,
          y: centerY + (Math.random() - 0.5) * 100,
          vx: (Math.random() - 0.5) * 4,
          vy: (Math.random() - 0.5) * 4 - 2, // Чуть вверх
          life: 1.0,
          decay: 0.02 + Math.random() * 0.03,
          size: 1 + Math.random() * 2,
          color: Math.random() > 0.5 ? '#F59E0B' : '#FFFFFF', // Янтарный или белый
        });
      }
    };

    const animate = () => {
      if (!this.isAnimating) {
        // Дорисовываем оставшиеся искры до конца
        if (this.sparks.length === 0) return;
      } else {
        createSpark();
      }
      
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const spark = this.sparks[i];
        
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vy += 0.1; // Гравитация
        spark.life -= spark.decay;
        
        if (spark.life <= 0) {
          this.sparks.splice(i, 1);
          continue;
        }
        
        this.ctx.beginPath();
        this.ctx.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
        this.ctx.fillStyle = spark.color;
        this.ctx.globalAlpha = spark.life;
        this.ctx.fill();
        
        // Хвост искры
        this.ctx.beginPath();
        this.ctx.moveTo(spark.x, spark.y);
        this.ctx.lineTo(spark.x - spark.vx * 3, spark.y - spark.vy * 3);
        this.ctx.strokeStyle = spark.color;
        this.ctx.lineWidth = spark.size * 0.5;
        this.ctx.stroke();
      }
      
      this.ctx.globalAlpha = 1.0;
      this.animationFrame = requestAnimationFrame(animate);
    };
    
    animate();
  }

  // Добавляем интерактивность: при наведении на 404 искры усиливаются
  bindInteractivity() {
    const svgContainer = document.querySelector('.error-404__visual');
    if (!svgContainer) return;
    
    svgContainer.addEventListener('mouseenter', () => {
      this.isAnimating = true;
      // Временно возобновляем генерацию искр при наведении
      const boost = setInterval(() => {
        if (!svgContainer.matches(':hover')) {
          clearInterval(boost);
          return;
        }
        const centerX = window.innerWidth / 2;
        const centerY = window.innerHeight / 2 - 50;
        for (let i = 0; i < 5; i++) {
          this.sparks.push({
            x: centerX + (Math.random() - 0.5) * 200,
            y: centerY + (Math.random() - 0.5) * 200,
            vx: (Math.random() - 0.5) * 6,
            vy: (Math.random() - 0.5) * 6 - 3,
            life: 1.0,
            decay: 0.03,
            size: 1 + Math.random() * 3,
            color: '#0EA5E9', // Синие искры при наведении
          });
        }
      }, 50);
    });
  }
}

export function initErrorPage() {
  const anim = new Error404Animation();
  anim.bindInteractivity();
}