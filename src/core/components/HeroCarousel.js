/**
 * @file HeroCarousel.js
 * A top-tier, 3D "Cover Flow" style hero carousel.
 * It uses a class-based state machine driven by CSS transitions for maximum performance
 * and a stunning visual effect. Gesture handling is powered by Hammer.js.
 */

import { router } from '../router.js';

// --- Private State & Helper Functions ---

let state = {
  currentIndex: 0,
  slides: [],
  dots: [],
  slideCount: 0,
  autoplayInterval: null,
};

/**
 * The core logic of the carousel. Updates CSS classes on the slides
 * to trigger the 3D animations defined in the stylesheet.
 */
function _updateSlideClasses() {
  state.slides.forEach((slide, index) => {
    slide.classList.remove('is-active', 'is-previous', 'is-next');

    if (index === state.currentIndex) {
      slide.classList.add('is-active');
    } else if (index === (state.currentIndex - 1 + state.slideCount) % state.slideCount) {
      slide.classList.add('is-previous');
    } else if (index === (state.currentIndex + 1) % state.slideCount) {
      slide.classList.add('is-next');
    }
  });

  state.dots.forEach((dot, index) => {
    dot.classList.toggle('active', index === state.currentIndex);
  });
}

function _nextSlide() {
  state.currentIndex = (state.currentIndex + 1) % state.slideCount;
  _updateSlideClasses();
}

function _previousSlide() {
  state.currentIndex = (state.currentIndex - 1 + state.slideCount) % state.slideCount;
  _updateSlideClasses();
}

function _startAutoplay() {
  clearInterval(state.autoplayInterval);
  state.autoplayInterval = setInterval(_nextSlide, 5000); // Cycle every 5 seconds
}

// --- Public Component Functions ---

/**
 * Renders the HTML structure for the 3D carousel.
 * @param {Array<object>} movies - An array of movie objects.
 * @returns {string} The HTML string for the carousel.
 */
export function HeroCarousel(movies) {
  const validMovies = movies.filter(movie => movie.backdropUrl).slice(0, 7); // Limit to 7 for performance
  if (validMovies.length === 0) return '';

  return `
    <section id="hero-carousel" class="relative w-full aspect-[16/9] md:aspect-[21/9]">
      <div class="hero-slide-container w-full h-full">
        ${validMovies.map((movie, index) => `
          <div class="hero-slide" data-movie-id="${movie.id}" data-index="${index}">
            <div class="block w-full h-full relative rounded-2xl overflow-hidden shadow-lg group">
              <img src="${movie.backdropUrl}" alt="${movie.title}" class="w-full h-full object-cover">
              <div class="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"></div>
              <div class="absolute bottom-0 left-0 right-0 p-4">
                <h3 class="text-white text-lg font-bold">${movie.title}</h3>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
      <div id="hero-dots" class="absolute bottom-[-20px] left-1/2 -translate-x-1/2 flex space-x-2">
        ${validMovies.map((_, index) => `
          <button class="hero-dot h-2 w-2 rounded-full transition-all duration-300 bg-white/50"></button>
        `).join('')}
      </div>
    </section>
  `;
}

/**
 * Initializes the carousel's functionality after it has been rendered to the DOM.
 */
export function initHeroCarousel() {
  const carousel = document.getElementById('hero-carousel');
  if (!carousel) return;

  // --- Initialize State ---
  state.slides = Array.from(carousel.querySelectorAll('.hero-slide'));
  state.dots = Array.from(carousel.querySelectorAll('.hero-dot'));
  state.slideCount = state.slides.length;
  state.currentIndex = 0;

  if (state.slideCount <= 1) {
    state.dots.forEach(d => d.style.display = 'none');
    _updateSlideClasses();
    return;
  }

  // --- Event Listeners ---
  state.dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
      if (state.currentIndex === index) return;
      state.currentIndex = index;
      _updateSlideClasses();
      _startAutoplay(); // Restart timer on interaction
    });
  });

  // Use event delegation for slide clicks
  const slideContainer = carousel.querySelector('.hero-slide-container');
  if (slideContainer) {
    slideContainer.addEventListener('click', (event) => {
      const activeSlide = event.target.closest('.hero-slide.is-active');
      if (activeSlide) {
        router.navigate(`/movie/${activeSlide.dataset.movieId}`);
      }
    });
  }

  // --- Gesture Handling with Hammer.js ---
  const hammer = new Hammer(carousel);
  hammer.on('swipeleft', () => {
    _nextSlide();
    _startAutoplay();
  });
  hammer.on('swiperight', () => {
    _previousSlide();
    _startAutoplay();
  });

  // --- Initial Setup ---
  _updateSlideClasses();
  _startAutoplay();

  // Cleanup interval on window unload to prevent memory leaks
  window.addEventListener('beforeunload', () => {
    clearInterval(state.autoplayInterval);
  });
}
