// ===== AutoTeamVologda — фронтенд (лёгкий: ~5 КБ JS, без библиотек анимации) =====
import '@fontsource-variable/manrope';
import '@fontsource/unbounded/400.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/600.css';
import './styles/main.scss';

import { initHeader } from './js/header.js';
import { initReveal, initCounters } from './js/motion.js';
import { initLightbox } from './js/lightbox.js';
import { initReviews, initMap, initFilters, initToday, initConsent, initCallHint } from './js/widgets.js';

const safe = (fn) => {
  try { fn(); } catch (err) { console.error(err); }
};

function boot() {
  [initHeader, initReveal, initCounters, initLightbox, initReviews, initMap, initFilters, initToday, initConsent, initCallHint].forEach(safe);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
