// ===== AutoTeamVologda — фронтенд =====
import '@fontsource/unbounded/400.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/600.css';
import '@fontsource/unbounded/700.css';
import '@fontsource-variable/manrope';
import '@fontsource/jetbrains-mono/400.css';
import './styles/main.scss';

import { initSmoothScroll, ScrollTrigger } from './js/core.js';
import { runPreloader } from './js/preloader.js';
import { initHeader } from './js/header.js';
import { initCursor, initMagnetic, initSpotlight, initTilt } from './js/cursor.js';
import { heroIntro, initHero } from './js/hero.js';
import { initScrollAnimations, initMarquee } from './js/scroll.js';
import { initBASection } from './js/baSlider.js';
import { initCalculator } from './js/calculator.js';
import { initLightbox } from './js/lightbox.js';
import { initReviews, initAccordion, initMap, initFilters, initRoll, initToday, initConsent, initCallHint } from './js/widgets.js';

const safe = (fn) => {
  try { fn(); } catch (err) { console.error(err); }
};

async function boot() {
  safe(initSmoothScroll);
  safe(initHeader);
  safe(initRoll);
  const introPromise = runPreloader();

  safe(initCursor);
  safe(initMagnetic);
  safe(initSpotlight);
  safe(initTilt);
  safe(initHero);
  safe(initMarquee);
  safe(initBASection);
  safe(initCalculator);
  safe(initLightbox);
  safe(initReviews);
  safe(initAccordion);
  safe(initMap);
  safe(initFilters);
  safe(initToday);
  safe(initConsent);
  safe(initCallHint);

  await introPromise;
  safe(heroIntro);
  safe(initScrollAnimations);
  ScrollTrigger.refresh();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
