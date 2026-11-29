import { $$, reduced } from './core.js';

// Мягкое появление блоков при прокрутке. Только opacity/transform → 60 fps даже на слабых телефонах.
export function initReveal() {
  const els = $$('[data-reveal]');
  if (reduced || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  els.forEach((el) => io.observe(el));
}

// Счётчики в цифрах: 0 → значение, один раз
export function initCounters() {
  const els = $$('[data-count]');
  if (!els.length || reduced || !('IntersectionObserver' in window)) return;
  const run = (el) => {
    const target = parseFloat(String(el.dataset.count).replace(',', '.'));
    if (!Number.isFinite(target)) return;
    const dec = String(el.dataset.count).includes(',') || String(el.dataset.count).includes('.') ? 1 : 0;
    const t0 = performance.now();
    const dur = 1100;
    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const v = target * (1 - Math.pow(1 - p, 3));
      el.textContent = v.toFixed(dec).replace('.', ',');
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}
