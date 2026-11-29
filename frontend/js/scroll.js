import { $, $$, gsap, ScrollTrigger, SplitText, reduced, lenis, isDesktop } from './core.js';

export function initScrollAnimations() {
  if (reduced) return;

  // Заголовки секций: строки выезжают из-под маски
  $$('[data-split]').forEach((el) => {
    const split = SplitText.create(el, { type: 'lines,words', mask: 'lines', linesClass: 'split-line', wordsClass: 'word' });
    gsap.from(split.words, {
      yPercent: 110,
      duration: 1.1,
      ease: 'power4.out',
      stagger: 0.04,
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  $$('[data-reveal]').forEach((el) => {
    gsap.from(el, { y: 40, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });

  $$('[data-stagger]').forEach((el) => {
    gsap.from(el.children, { y: 50, opacity: 0, duration: 1, ease: 'power3.out', stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  ScrollTrigger.batch('[data-reveal-card]', {
    start: 'top 92%',
    once: true,
    onEnter: (els) => gsap.from(els, { y: 70, opacity: 0, scale: 0.96, duration: 1.1, ease: 'power3.out', stagger: 0.1, clearProps: 'transform,opacity' }),
  });

  // Раскрытие картинок «шторкой»
  $$('[data-clip-reveal]').forEach((el) => {
    const img = el.querySelector('img');
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    tl.fromTo(el, { clipPath: 'inset(18% 12% 18% 12% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 22px)', duration: 1.5, ease: 'power4.inOut' });
    if (img) tl.from(img, { scale: 1.35, duration: 1.8, ease: 'power3.out' }, 0);
  });

  // Параллакс
  $$('[data-parallax]').forEach((el) => {
    const v = parseFloat(el.dataset.parallax) || 10;
    gsap.fromTo(el, { yPercent: -v / 2 }, { yPercent: v / 2, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  // Манифест: слова «загораются» по мере прокрутки
  $$('[data-words]').forEach((el) => {
    const split = SplitText.create(el, { type: 'words', wordsClass: 'word' });
    gsap.to(split.words, {
      color: '#eef0f4',
      stagger: 0.1,
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: true },
    });
  });

  initCounters();
  initSteps();
  initHorizontal();
}

export function initCounters() {
  $$('[data-count]').forEach((el) => {
    const end = parseFloat(String(el.dataset.count).replace(/\s/g, '').replace(',', '.'));
    if (Number.isNaN(end)) { el.textContent = el.dataset.count; return; }
    if (reduced) { el.textContent = end.toLocaleString('ru-RU'); return; }
    const obj = { v: 0 };
    gsap.to(obj, {
      v: end,
      duration: 2.2,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: () => { el.textContent = Math.round(obj.v).toLocaleString('ru-RU').replace(/\s/g, '\u00A0'); },
    });
  });
}

function initSteps() {
  const wrap = $('[data-steps]');
  if (!wrap) return;
  const line = $('[data-steps-line]', wrap);
  gsap.to(line, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: wrap, start: 'top 65%', end: 'bottom 65%', scrub: true } });
  $$('[data-step]', wrap).forEach((step) => {
    ScrollTrigger.create({ trigger: step, start: 'top 65%', end: 'bottom 65%', toggleClass: { targets: step, className: 'is-active' }, onLeave: () => step.classList.add('is-active') });
  });
}

// Горизонтальная лента услуг (только десктоп)
function initHorizontal() {
  const section = $('[data-hsection]');
  if (!section) return;
  const pin = $('[data-hpin]', section);
  const track = $('[data-htrack]', section);
  const progress = $('[data-hprogress]', section);
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: pin,
        start: 'top top',
        end: () => `+=${dist()}`,
        pin: true,
        scrub: 0.8,
        invalidateOnRefresh: true,
        anticipatePin: 1,
        onUpdate: (self) => { if (progress) progress.style.transform = `scaleX(${self.progress})`; },
      },
    });
    // карточки слегка «въезжают» с наклоном
    $$('.scard', track).forEach((card) => {
      gsap.from(card, {
        rotateY: -12, opacity: 0.35, scale: 0.94, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 60%', scrub: true },
      });
    });
    return () => tween.kill();
  });
  void isDesktop;
}

// Бегущая строка, реагирующая на скорость и направление прокрутки
export function initMarquee() {
  const el = $('[data-marquee]');
  if (!el) return;
  const track = $('.marquee__track', el);
  const group = $('.marquee__group', el);
  if (reduced) return;
  let x = 0;
  let dir = -1;
  let visible = true;
  let skew = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(el);
  ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onUpdate: (self) => { dir = self.direction === 1 ? -1 : 1; } });
  gsap.ticker.add(() => {
    if (!visible) return;
    const w = group.offsetWidth;
    const vel = lenis ? lenis.velocity : 0;
    const boost = 1 + Math.min(Math.abs(vel) / 6, 8);
    x += dir * 0.7 * boost;
    if (x <= -w) x += w;
    if (x > 0) x -= w;
    skew += ((Math.max(-10, Math.min(10, vel * 0.4))) - skew) * 0.1;
    track.style.transform = `translate3d(${x}px,0,0) skewX(${-skew}deg)`;
  });
}
