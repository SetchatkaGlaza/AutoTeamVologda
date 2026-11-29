import { $, $$, gsap, ScrollTrigger, reduced } from './core.js';

export function initBA(slider, { hint = true } = {}) {
  if (!slider || slider.dataset.baReady) return;
  slider.dataset.baReady = '1';
  const range = $('.ba-slider__range', slider);
  const state = { pos: 50 };
  const set = (p) => {
    state.pos = Math.max(0, Math.min(100, p));
    slider.style.setProperty('--pos', `${state.pos}%`);
    if (range) range.value = String(Math.round(state.pos));
  };
  const fromEvent = (e) => {
    const r = slider.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * 100;
  };
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let decided = false;

  slider.addEventListener('pointerdown', (e) => {
    dragging = true;
    decided = e.pointerType === 'mouse';
    startX = e.clientX;
    startY = e.clientY;
    gsap.killTweensOf(state);
    if (decided) {
      slider.setPointerCapture(e.pointerId);
      slider.classList.add('is-dragging');
      gsap.to(state, { pos: fromEvent(e), duration: 0.35, ease: 'power3.out', onUpdate: () => set(state.pos) });
    }
  });
  slider.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    if (!decided) {
      // на тач-устройствах различаем горизонтальный свайп и вертикальный скролл
      const dx = Math.abs(e.clientX - startX);
      const dy = Math.abs(e.clientY - startY);
      if (dx < 6 && dy < 6) return;
      if (dy > dx) { dragging = false; return; }
      decided = true;
      slider.setPointerCapture(e.pointerId);
      slider.classList.add('is-dragging');
    }
    set(fromEvent(e));
  });
  const end = () => { dragging = false; slider.classList.remove('is-dragging'); };
  slider.addEventListener('pointerup', end);
  slider.addEventListener('pointercancel', end);
  range?.addEventListener('input', () => set(Number(range.value)));

  // подсказка: шторка «показывает себя» при появлении в зоне видимости
  if (hint && !reduced) {
    ScrollTrigger.create({
      trigger: slider,
      start: 'top 70%',
      once: true,
      onEnter: () => {
        gsap.timeline()
          .to(state, { pos: 78, duration: 0.9, ease: 'power3.inOut', onUpdate: () => set(state.pos) })
          .to(state, { pos: 22, duration: 1.1, ease: 'power3.inOut', onUpdate: () => set(state.pos) })
          .to(state, { pos: 50, duration: 0.8, ease: 'power3.inOut', onUpdate: () => set(state.pos) });
      },
    });
  }
}

export function initBASection() {
  $$('[data-ba]').forEach((s) => initBA(s));
  const tabs = $('[data-ba-tabs]');
  if (!tabs) return;
  const btns = $$('[data-ba-tab]', tabs);
  const ink = $('.tabs__ink', tabs);
  const moveInk = (btn) => {
    if (!ink || !btn) return;
    ink.style.width = `${btn.offsetWidth}px`;
    ink.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop - 5}px)`;
  };
  btns.forEach((b) => b.addEventListener('click', () => {
    btns.forEach((x) => { x.classList.toggle('is-active', x === b); x.setAttribute('aria-selected', String(x === b)); });
    $$('[data-ba-item]').forEach((it) => it.classList.toggle('is-active', it.dataset.baItem === b.dataset.baTab));
    moveInk(b);
    ScrollTrigger.refresh();
  }));
  const place = () => moveInk(btns.find((b) => b.classList.contains('is-active')));
  place();
  window.addEventListener('resize', place);
  document.fonts?.ready.then(place);
}
