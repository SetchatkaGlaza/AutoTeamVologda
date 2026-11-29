import { $, $$, gsap, finePointer, reduced } from './core.js';

export function initCursor() {
  if (!finePointer || reduced) return;
  const cursor = $('.cursor');
  if (!cursor) return;
  document.documentElement.classList.add('has-cursor');
  const ring = $('.cursor__ring', cursor);
  const dot = $('.cursor__dot', cursor);
  const label = $('.cursor__label', cursor);
  const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
  const dx = gsap.quickTo(dot, 'x', { duration: 0.08 });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.08 });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    rx(e.clientX); ry(e.clientY); dx(e.clientX); dy(e.clientY);
    cursor.classList.remove('is-hidden');
  }, { passive: true });
  document.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));

  document.addEventListener('pointerover', (e) => {
    const withLabel = e.target.closest('[data-cursor]');
    const link = e.target.closest('a, button, label, summary, [role="checkbox"], input[type="range"]');
    cursor.classList.toggle('is-label', Boolean(withLabel));
    cursor.classList.toggle('is-link', !withLabel && Boolean(link));
    if (withLabel) label.textContent = withLabel.dataset.cursor;
  });
}

export function initMagnetic() {
  if (!finePointer || reduced) return;
  $$('[data-magnetic]').forEach((el) => {
    const strength = parseFloat(el.dataset.magnetic) || 0.35;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * strength);
      yTo((e.clientY - r.top - r.height / 2) * strength);
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.4)' });
    });
  });
}

export function initSpotlight() {
  if (!finePointer) return;
  $$('[data-spotlight]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

export function initTilt() {
  if (!finePointer || reduced) return;
  $$('[data-tilt]').forEach((el) => {
    gsap.set(el, { transformPerspective: 1000 });
    const rX = gsap.quickTo(el, 'rotationX', { duration: 0.6, ease: 'power3' });
    const rY = gsap.quickTo(el, 'rotationY', { duration: 0.6, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      rY(((e.clientX - r.left) / r.width - 0.5) * 8);
      rX(-((e.clientY - r.top) / r.height - 0.5) * 8);
    });
    el.addEventListener('pointerleave', () => { rX(0); rY(0); });
  });
}
