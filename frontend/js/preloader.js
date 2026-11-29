import { gsap, $ } from './core.js';

// Прелоадер показывается один раз за сессию. Возвращает Promise — момент, когда можно запускать интро.
export function runPreloader() {
  const root = document.documentElement;
  const el = $('[data-preloader]');
  if (!root.classList.contains('is-intro') || !el) {
    root.classList.add('is-ready');
    return Promise.resolve(false);
  }
  const count = $('[data-preloader-count]', el);
  const state = { p: 0 };
  const loaded = new Promise((res) => (document.readyState === 'complete' ? res() : window.addEventListener('load', res, { once: true })));
  const maxWait = new Promise((res) => setTimeout(res, 3500));

  return new Promise((resolve) => {
    const tl = gsap.timeline();
    tl.to(state, {
      p: 0.85,
      duration: 1.5,
      ease: 'power2.inOut',
      onUpdate: () => {
        el.style.setProperty('--p', state.p);
        count.textContent = Math.round(state.p * 100);
      },
    });
    Promise.all([Promise.race([loaded, maxWait]), new Promise((r) => tl.eventCallback('onComplete', r))]).then(() => {
      gsap
        .timeline({
          onComplete: () => {
            el.remove();
            root.classList.remove('is-intro');
          },
        })
        .to(state, {
          p: 1,
          duration: 0.5,
          ease: 'power2.out',
          onUpdate: () => {
            el.style.setProperty('--p', state.p);
            count.textContent = Math.round(state.p * 100);
          },
        })
        .to($('.preloader__inner', el), { y: -40, opacity: 0, duration: 0.5, ease: 'power3.in' }, '+=0.1')
        .to($('.preloader__curtain', el), { scaleY: 1, duration: 0.6, ease: 'power4.inOut' }, '<0.1')
        .add(() => {
          try { sessionStorage.setItem('atv-intro', '1'); } catch (e) { /* noop */ }
          root.classList.add('is-ready');
          resolve(true);
        })
        .to(el, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' });
    });
  });
}
