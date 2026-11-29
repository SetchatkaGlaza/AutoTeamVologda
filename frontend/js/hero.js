import { $, $$, gsap, SplitText, reduced, finePointer } from './core.js';

// Интро первого экрана (главная и внутренние страницы)
export function heroIntro() {
  const title = $('[data-hero-title]');
  const items = $$('[data-hero-in]');
  const header = $('[data-header]');
  const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
  if (!title && !items.length) return tl;

  if (reduced) {
    gsap.set([title, ...items].filter(Boolean), { opacity: 1 });
    return tl;
  }
  if (header) tl.from(header, { yPercent: -100, duration: 1, clearProps: 'transform' }, 0);
  if (title) {
    gsap.set(title, { opacity: 1 });
    const split = SplitText.create(title, { type: 'lines,words', mask: 'lines', linesClass: 'split-line', wordsClass: 'word' });
    tl.from(split.words, { yPercent: 115, rotate: 4, duration: 1.2, stagger: 0.06 }, 0.1);
  }
  if (items.length) {
    gsap.set(items, { opacity: 1 });
    tl.from(items, { y: 30, opacity: 0, duration: 1, stagger: 0.09 }, 0.35);
  }
  const video = $('[data-hero-video]');
  if (video) tl.from(video, { scale: 1.3, duration: 2.2, ease: 'power3.out' }, 0);
  const badge = $('[data-hero-badge]');
  if (badge) tl.from(badge, { scale: 0, rotate: -90, duration: 1.2, ease: 'back.out(1.6)' }, 0.6);
  return tl;
}

export function initHero() {
  const hero = $('[data-hero]');
  if (!hero) return;
  const video = $('[data-hero-video]', hero);
  const toggle = $('[data-video-toggle]', hero);

  // экономия трафика: без видео при Save-Data
  if (video && (navigator.connection?.saveData || reduced)) {
    video.removeAttribute('autoplay');
    video.pause();
    video.querySelectorAll('source').forEach((s) => s.remove());
    video.load();
    toggle?.remove();
  }

  if (video && toggle) {
    toggle.addEventListener('click', () => {
      if (video.paused) { video.play(); toggle.innerHTML = '<svg><use href="#i-pause"/></svg>'; toggle.setAttribute('aria-label', 'Пауза фонового видео'); }
      else { video.pause(); toggle.innerHTML = '<svg><use href="#i-play"/></svg>'; toggle.setAttribute('aria-label', 'Включить фоновое видео'); }
    });
  }

  // видео не тратит ресурсы, когда первый экран не виден
  if (video && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => {
      if (!video.querySelector('source')) return;
      if (e.isIntersecting && toggle?.getAttribute('aria-label') !== 'Включить фоновое видео') video.play().catch(() => {});
      else if (!e.isIntersecting) video.pause();
    }).observe(hero);
  }

  if (!reduced) {
    // уход первого экрана при скролле
    const inner = $('.hero__inner', hero);
    gsap.to(inner, { yPercent: -18, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to($('[data-hero-media]', hero), { yPercent: 18, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  }

  initSparks(hero);
}

// ---------- Искры сварки на canvas ----------
function initSparks(hero) {
  const canvas = $('[data-sparks]', hero);
  if (!canvas || reduced) return;
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let w = 0;
  let h = 0;
  let visible = true;
  const parts = [];
  const MAX = finePointer ? 260 : 90;

  const resize = () => {
    w = hero.clientWidth;
    h = hero.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const ember = () => ({
    kind: 'ember',
    x: Math.random() * w,
    y: h + 10,
    vx: (Math.random() - 0.5) * 0.3,
    vy: -(0.3 + Math.random() * 0.9),
    life: 0,
    max: 260 + Math.random() * 260,
    r: 0.6 + Math.random() * 1.6,
    hue: Math.random() < 0.6 ? 200 : 25,
  });

  const burst = (x, y, n = 10) => {
    for (let i = 0; i < n && parts.length < MAX; i += 1) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4;
      const sp = 2 + Math.random() * 6;
      parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: 30 + Math.random() * 40, hue: Math.random() < 0.7 ? 32 : 200 });
    }
  };

  let lastBurst = 0;
  if (finePointer) {
    hero.addEventListener('pointermove', (e) => {
      const now = performance.now();
      if (now - lastBurst < 40) return;
      lastBurst = now;
      const r = hero.getBoundingClientRect();
      burst(e.clientX - r.left, e.clientY - r.top, 4);
    });
    hero.addEventListener('pointerdown', (e) => {
      const r = hero.getBoundingClientRect();
      burst(e.clientX - r.left, e.clientY - r.top, 40);
    });
  }

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);

  const tick = () => {
    if (!visible) return;
    ctx.clearRect(0, 0, w, h);
    if (parts.length < MAX && Math.random() < (finePointer ? 0.5 : 0.25)) parts.push(ember());
    ctx.globalCompositeOperation = 'lighter';
    for (let i = parts.length - 1; i >= 0; i -= 1) {
      const p = parts[i];
      p.life += 1;
      if (p.kind === 'spark') {
        p.vy += 0.18;
        p.vx *= 0.985;
        const px = p.x;
        const py = p.y;
        p.x += p.vx;
        p.y += p.vy;
        const t = 1 - p.life / p.max;
        ctx.strokeStyle = `hsla(${p.hue}, 100%, ${70 + t * 25}%, ${t})`;
        ctx.lineWidth = 1.4 * t + 0.3;
        ctx.beginPath();
        ctx.moveTo(px - p.vx * 1.5, py - p.vy * 1.5);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      } else {
        p.x += p.vx + Math.sin((p.life + i) * 0.02) * 0.25;
        p.y += p.vy;
        const t = p.life / p.max;
        const alpha = Math.sin(t * Math.PI) * (0.5 + Math.random() * 0.5);
        ctx.fillStyle = `hsla(${p.hue}, 100%, 65%, ${alpha * 0.8})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (p.life >= p.max || p.y < -20 || p.x < -20 || p.x > w + 20 || p.y > h + 40) parts.splice(i, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  gsap.ticker.add(tick);
}
