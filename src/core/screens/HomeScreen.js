/**
 * @file HomeScreen.js
 * A top-tier, highly optimized home screen. Features a 3D hero carousel and a
 * data-driven infinite scroll feed with "View All" links to dedicated grid pages.
 * Performance is maximized using requestIdleCallback and animated content loading.
 */

import { router } from '../router.js';
import { auth } from '../../lib/firebase.js';
import { getTrendingMovies, getPopularMovies, getTopRatedMovies, getUpcomingMovies, getNowPlayingMovies } from '../../lib/tmdb.js';
import { getPersonalizedFeed } from '../../lib/algorithm.js';
import { MovieCard } from '../components/MovieCard.js';
import { HeroCarousel, initHeroCarousel } from '../components/HeroCarousel.js';

// --- UI Helper Functions ---

/**
 * Creates a horizontal movie shelf with a title and a "View All" link.
 * @param {string} title - The title of the shelf.
 *  @param {object[]} movies - Array of movie objects.
 * @param {string} shelfId - A unique ID for the shelf element.
 * @param {string} [type] - Optional. The type for the "View All" link (e.g., 'popular').
 * @returns {string} The HTML string for the movie shelf.
 */
function createMovieShelf(title, movies, shelfId, type) {
  if (!movies || movies.length === 0) return '';

  // Conditionally render the "View All" link only if a 'type' is provided.
  const viewAllLink = type
    ? `<a href="#/grid/${type}" class="text-sm text-accentText hover:text-darkAccent transition-colors flex items-center gap-1">
         View All <ion-icon name="chevron-forward-outline"></ion-icon>
       </a>`
    : '';

  return `
    <section id="${shelfId}" class="mb-8 fade-in-item">
      <div class="flex justify-between items-center mb-4 px-4">
        <h2 class="text-xl font-bold text-white">${title}</h2>
        ${viewAllLink}
      </div>
      <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide px-4">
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
      <h2 class="text-xl font-bold text-white mb-4 px-4">${title}</h2>
      <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide px-4">
        ${Array(5).fill(skeletonCard).join('')}
      </div>
    </section>
  `;
}

const createSkeletonHero = () => `<div class="w-full aspect-video bg-ratingBox rounded-2xl animate-pulse"></div>`;

// In src/core/screens/HomeScreen.js

function render() {
  // This new structure is clean, semantic, and designed for a modern UI.
  const skeletonUI = `
    <div id="home-screen-container" class="relative flex-1 pb-10 min-h-full w-full bg-primary overflow-x-hidden">
      
      <div class="absolute top-0 left-0 w-full h-1/2 z-0">
        <img src="/assets/images/bg.png" alt="Abstract background" class="w-full h-full object-cover opacity-20" />
      </div>

      <header class="sticky top-0 left-0 w-full z-40 px-4 py-2 bg-transparent backdrop-blur-sm">
        <div class="flex justify-between items-center">
          
          <img class="w-36" src="/assets/images/logo-text.svg" alt="Muvee Logo" />
          
          <a href="#/search" class="text-white p-2 w-10 h-10 flex justify-center items-center rounded-full hover:bg-ratingBox transition-colors">
            <ion-icon name="search-outline" class="text-2xl"></ion-icon>
          </a>
        </div>
      </header>

      <main class="relative z-10">
        <div class="px-4 mt-4">
          <div id="hero-container">${createSkeletonHero()}</div>
        </div>


        <div class="mt-8">
          <div id="home-feed-content" class="scrollbar-hide">
            ${createSkeletonShelf('Loading...')}
          </div>
          <div id="page-loader" class="flex justify-center items-center h-20">
            <div class="w-8 h-8 border-4 border-ratingBox border-t-darkAccent rounded-full animate-spin"></div>
          </div>
        </div>
      </main>

    </div>
  `;
  return skeletonUI;
}



async function after_render() {
  const homeScreenContainer = document.getElementById('home-screen-container');
  const heroContainer = document.getElementById('hero-container');
  const feedContainer = document.getElementById('home-feed-content');
  if (!homeScreenContainer || !heroContainer || !feedContainer) return;

  homeScreenContainer.addEventListener('click', (event) => {
    const movieCard = event.target.closest('.movie-card');
    if (movieCard && movieCard.dataset.movieId) {
      router.navigate(`/movie/${movieCard.dataset.movieId}`);
    }
  });

  const heroMovies = await getTrendingMovies();
  if (heroMovies && heroMovies.length > 0) {
    heroContainer.innerHTML = HeroCarousel(heroMovies);
    initHeroCarousel();
  }

  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(loadFeedContent);
  } else {
    setTimeout(loadFeedContent, 100);
  }

  async function loadFeedContent() {
    const userId = auth.currentUser?.uid;

    const shelfQueue = [
      {
        id: 'shelf-1',
        title: userId ? 'Recommended For You' : 'Popular Movies',
        fetcher: () => userId ? getPersonalizedFeed(userId, 1) : getPopularMovies(1),
        type: userId ? null : 'popular', // No "View All" for personalized feed
      },
      {
        id: 'shelf-2',
        title: 'Now Playing',
        fetcher: getNowPlayingMovies,
        type: 'now_playing',
      },
      {
        id: 'shelf-3',
        title: 'Top Rated',
        fetcher: getTopRatedMovies,
        type: 'top_rated',
      },
      {
        id: 'shelf-4',
        title: 'Coming Soon',
        fetcher: getUpcomingMovies,
        type: 'upcoming',
      },
    ];

    let currentShelfIndex = 0;

    feedContainer.innerHTML = '';
    const firstShelf = shelfQueue[currentShelfIndex];
    const firstShelfMovies = await firstShelf.fetcher();
    const firstShelfHTML = createMovieShelf(firstShelf.title, firstShelfMovies, firstShelf.id, firstShelf.type);
    feedContainer.insertAdjacentHTML('beforeend', firstShelfHTML);
    document.getElementById(firstShelf.id)?.classList.add('is-visible');
    currentShelfIndex++;

    const pageLoader = document.getElementById('page-loader');
    if (!pageLoader) return;

    const pageObserver = new IntersectionObserver(async (entries) => {
      if (entries[0].isIntersecting) {
        if (currentShelfIndex >= shelfQueue.length) {
          pageLoader.style.display = 'none';
          pageObserver.disconnect();
          return;
        }

        const nextShelf = shelfQueue[currentShelfIndex];
        const movies = await nextShelf.fetcher();
        const newContentHTML = createMovieShelf(nextShelf.title, movies, nextShelf.id, nextShelf.type);
        
        if (newContentHTML) {
          feedContainer.insertAdjacentHTML('beforeend', newContentHTML);
          setTimeout(() => {
            document.getElementById(nextShelf.id)?.classList.add('is-visible');
          }, 50);
        }
        
        currentShelfIndex++;
      }
    }, { rootMargin: '400px' });

    pageObserver.observe(pageLoader);
  }
}

export const HomeScreen = {
  render,
  after_render,
  layout: 'AppShellLayout'
};