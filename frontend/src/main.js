// frontend/src/main.js

// ============================================
// ГЛАВНЫЙ ФАЙЛ JAVASCRIPT
// ============================================

// Импорт стилей
import './styles/main.scss';

// Импорт модулей
import { initHeader } from './scripts/header.js';
import { initMobileMenu } from './scripts/mobileMenu.js';
import { initScrollAnimations } from './scripts/scrollAnimations.js';
import { initSmoothScroll } from './scripts/smoothScroll.js';
import { initPreloader } from './scripts/preloader.js';
import { initHeroVideo } from './scripts/heroVideo.js';
import { initConfigurator } from './scripts/configurator.js';
import { initBeforeAfterSlider } from './scripts/beforeAfterSlider.js';
import { initBookingForm } from './scripts/bookingForm.js';
import { initMiniContactsMap } from './scripts/miniContactsMap.js';
import { initServiceTabs } from './scripts/serviceTabs.js';
import { initGalleryManager } from './scripts/galleryManager.js';
import { initLightbox } from './scripts/lightbox.js';
import { initReviewManager } from './scripts/reviewForm.js';
import { initBookingFormFull } from './scripts/bookingFormFull.js';
import { initContactsPage } from './scripts/contactsMap.js';
import { initPrivacyToc } from './scripts/privacyToc.js';
import { initErrorPage } from './scripts/errorAnimation.js'; // <-- ДОБАВЛЕНО

// Инициализация при загрузке DOM
document.addEventListener('DOMContentLoaded', () => {
  console.log('🚀 AutoTeamVologda Frontend initialized');
  console.log('📦 Modules: Preloader, Header, MobileMenu, ScrollAnimations, SmoothScroll, HeroVideo, Configurator, BeforeAfterSlider, BookingForm, MiniContactsMap, ServiceTabs, GalleryManager, Lightbox');
  
  // Preloader должен инициализироваться первым
  initPreloader();
  
  // Остальные модули
  initHeader();
  initMobileMenu();
  initScrollAnimations();
  initSmoothScroll();
  initHeroVideo();
  initConfigurator();
  initBeforeAfterSlider();
  initBookingForm();
  initMiniContactsMap();
  initServiceTabs();
  initGalleryManager();
  initLightbox();
  initReviewManager();
  initBookingFormFull();
  initContactsPage();
  initPrivacyToc();
  initErrorPage(); // <-- ДОБАВЛЕНО
});