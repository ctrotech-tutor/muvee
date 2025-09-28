/**
 * @file HeroCarousel.js
 * A self-contained, interactive, and auto-playing hero carousel component.
 */

import { router } from '../router.js';

// --- Private State & Helper Functions ---

let slideInterval;
let currentSlideIndex = 0;
let slides = [];
let dots = [];
let isTransitioning = false;

function _updateCarouselUI(instant = false) {
  if (slides.length === 0) return;
  isTransitioning = true;

  const slideContainer = document.querySelector('.hero-slide-container');
  if (slideContainer) {
    // Use 'instant' to jump immediately without animation (for resizing).
    slideContainer.style.transition = instant ? 'none' : 'transform 0.5s ease-in-out';
    slideContainer.style.transform = `translateX(-${currentSlideIndex * 100}%)`;
  }

  dots.forEach((dot, index) => {
    dot.classList.toggle('bg-white', index === currentSlideIndex);
    dot.classList.toggle('bg-white/50', index !== currentSlideIndex);
  });

  // Allow new transitions after the animation completes.
  setTimeout(() => {
    isTransitioning = false;
  }, 500);
}

function _nextSlide() {
  if (isTransitioning) return;
  currentSlideIndex = (currentSlideIndex + 1) % slides.length;
  _updateCarouselUI();
}

function _startAutoplay() {
  // Clear any existing interval to prevent duplicates.
  clearInterval(slideInterval);
  slideInterval = setInterval(_nextSlide, 7000); // Auto-play every 7 seconds
}

// --- Public Component Functions ---

/**
 * Renders the HTML structure for the hero carousel.
 * @param {Array<object>} movies - An array of movie objects for the carousel.
 * @returns {string} The HTML string for the carousel.
 */
export function HeroCarousel(movies) {
  // Filter out movies that don't have a backdrop to avoid broken UI
  const validMovies = movies.filter(movie => movie.backdropUrl);
  if (validMovies.length === 0) return '';

  return `
    <section id="hero-carousel" class="relative w-full aspect-[16/9] md:aspect-[21/9] bg-ratingBox overflow-hidden">
      <div class="hero-slide-container flex h-full">
        ${validMovies.map(movie => `
          <div class="hero-slide flex-shrink-0 w-full h-full relative" data-movie-id="${movie.id}">
            <img src="${movie.backdropUrl}" alt="${movie.title}" class="w-full h-full object-cover">
            <div class="absolute inset-0 bg-gradient-to-t from-primary via-primary/50 to-transparent"></div>
            <div class="absolute bottom-0 left-0 p-4 md:p-8 text-white">
              <h2 class="text-2xl md:text-4xl font-bold">${movie.title}</h2>
              <!-- We can add a "Watch Trailer" button here later -->
            </div>
          </div>
        `).join('')}
      </div>
      <div id="hero-dots" class="absolute bottom-5 left-1/2 -translate-x-1/2 flex space-x-2">
        ${validMovies.map((_, index) => `
          <button class="hero-dot h-2 w-2 rounded-full transition-colors ${index === 0 ? 'bg-white' : 'bg-white/50'}"></button>
        `).join('')}
      </div>
    </section>
  `;
}

/**
 * Initializes the carousel's functionality (autoplay, swiping, etc.)
 * after it has been rendered to the DOM.
 */
export function initHeroCarousel() {
  const carousel = document.getElementById('hero-carousel');
  if (!carousel) return;

  slides = Array.from(carousel.querySelectorAll('.hero-slide'));
  dots = Array.from(carousel.querySelectorAll('.hero-dot'));

  // --- Event Listeners ---

  // Dot navigation
  dots.forEach((dot, index) => {
    dot.addEventListener('click', () => {
      if (isTransitioning) return;
      currentSlideIndex = index;
      _updateCarouselUI();
      _startAutoplay(); // Restart autoplay timer on manual interaction
    });
  });

  // Click on slide to navigate
  slides.forEach(slide => {
    slide.addEventListener('click', () => {
      const movieId = slide.dataset.movieId;
      if (movieId) {
        router.navigate(`/movie/${movieId}`);
      }
    });
  });

  // Basic swipe detection (can be enhanced with a library like Hammer.js if needed)
  let touchStartX = 0;
  carousel.addEventListener('touchstart', (e) => touchStartX = e.touches[0].clientX);
  carousel.addEventListener('touchend', (e) => {
    const touchEndX = e.changedTouches[0].clientX;
    if (touchStartX - touchEndX > 50) { // Swipe left
      _nextSlide();
    } else if (touchEndX - touchStartX > 50) { // Swipe right
      currentSlideIndex = (currentSlideIndex - 1 + slides.length) % slides.length;
      _updateCarouselUI();
    }
    _startAutoplay(); // Restart autoplay on swipe
  });

  // Start the auto-play
  _startAutoplay();
}




/**
 * @file HomeScreen.js
 * This is the final, robust version that correctly handles event delegation
 * within the component itself, ensuring movie card clicks always work.
 */

import { router } from '../router.js';
import { auth } from '../../lib/firebase.js';
import { getTrendingMovies, getPopularMovies, getTopRatedMovies, getMoviesByGenre, getUpcomingMovies } from '../../lib/tmdb.js';
import { getPersonalizedFeed } from '../../lib/algorithm.js'; 
import { MovieCard } from '../components/MovieCard.js';
import { HeroCarousel, initHeroCarousel } from '../components/HeroCarousel.js';

// --- UI Helper Functions ---
function createMovieShelf(title, movies) {
  if (!movies || movies.length === 0) return '';
  return `
    <section class="mb-8">
      <h2 class="text-xl font-bold text-white mb-4 px-5">${title}</h2>
      <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide px-5">
        ${movies.map(MovieCard).join('')}
      </div>
    </section>
  `;
}

function createSkeletonShelf(title) {
  const skeletonCard = `
    <div class="flex-shrink-0 w-32 md:w-40">
      <div class="aspect-[2/3] bg-ratingBox rounded-lg animate-pulse"></div>
      <div class="h-4 bg-ratingBox rounded mt-2 w-3/4 animate-pulse"></div>
    </div>
  `;
  return `
    <section class="mb-8">
      <h2 class="text-xl font-bold text-white mb-4 px-5">${title}</h2>
      <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide px-5">
        ${Array(5).fill(skeletonCard).join('')}
      </div>
    </section>
  `;
}

const createSkeletonHero = () => `<div class="w-full aspect-[16/9] md:aspect-[21/9] bg-ratingBox animate-pulse"></div>`;

// --- Main Screen Component ---

function render() {
  // [THE FIX - PART 1] We create a stable parent container: #home-screen-container
  const skeletonUI = `
    <div id="home-screen-container" class="flex-1 scrollbar-hide pb-10 min-h-full w-full">
      <div id="hero-container">${createSkeletonHero()}</div>
      <div class="mt-8">
        <div id="home-feed-content" class="scrollbar-hide">
          ${createSkeletonShelf('Recommended For You')}
        </div>
        <div id="page-loader" class="flex justify-center items-center h-20">
          <div class="w-8 h-8 border-4 border-ratingBox border-t-darkAccent rounded-full animate-spin"></div>
        </div>
      </div>
    </div>
  `;
  return skeletonUI;
}

async function after_render() {
  setTimeout(async () => {
    // [THE FIX - PART 2] We attach the listener to the stable parent container.
    const homeScreenContainer = document.getElementById('home-screen-container');
    if (homeScreenContainer) {
      homeScreenContainer.addEventListener('click', (event) => {
        const movieCard = event.target.closest('.movie-card');
        if (movieCard) {
          const movieId = movieCard.dataset.movieId;
          if (movieId) {
            router.navigate(`/movie/${movieId}`);
          }
        }
      });
    }

    const heroContainer = document.getElementById('hero-container');
    const feedContainer = document.getElementById('home-feed-content');
    if (!heroContainer || !feedContainer) return;

    const userId = auth.currentUser?.uid;

    // --- Load Initial Page ---
    const [heroMoviesResult, firstShelfResult] = await Promise.allSettled([
      getTrendingMovies(),
      userId ? getPersonalizedFeed(userId, 1) : getPopularMovies(1)
    ]);

    if (heroMoviesResult.status === 'fulfilled') {
      heroContainer.innerHTML = HeroCarousel(heroMoviesResult.value.slice(0, 5));
      initHeroCarousel();
    }

    if (firstShelfResult.status === 'fulfilled') {
      const shelfTitle = userId ? 'Recommended For You' : 'Popular Movies';
      feedContainer.innerHTML = createMovieShelf(shelfTitle, firstShelfResult.value);
    }

    // --- Setup Vertical Infinite Scroll ---
    let currentPage = 2;
    let isFetchingPage = false;
    const pageLoader = document.getElementById('page-loader');
    if (!pageLoader) return;

    const pageObserver = new IntersectionObserver(async (entries) => {
      if (entries[0].isIntersecting && !isFetchingPage) {
        isFetchingPage = true;
        
        let newContentHTML = '';
        switch (currentPage) {
          case 2:
            const popularMovies = await getPopularMovies();
            newContentHTML += createMovieShelf('Popular', popularMovies);
            break;
          case 3:
            const topRatedMovies = await getTopRatedMovies();
            newContentHTML += createMovieShelf('Top Rated', topRatedMovies);
            break;
          case 4:
            const actionMovies = await getMoviesByGenre(28);
            newContentHTML += createMovieShelf('Action Movies', actionMovies);
            break;
            case 5:
            const upcomingMovies = await getUpcomingMovies(28);
            newContentHTML += createMovieShelf('Upcoming Movies', upcomingMovies);
            break;
          default:
            pageLoader.style.display = 'none';
            pageObserver.disconnect();
            isFetchingPage = false;
            return;
        }

        if (newContentHTML) {
          feedContainer.insertAdjacentHTML('beforeend', newContentHTML);
        }
        
        currentPage++;
        isFetchingPage = false;
      }
    }, { rootMargin: '400px' });

    pageObserver.observe(pageLoader);
  }, 0);
}

export const HomeScreen = {
  render,
  after_render,
  layout: 'AppShellLayout'
};



