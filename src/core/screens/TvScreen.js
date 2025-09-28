/**
 * @file TvScreen.js
 * The main screen for TV shows, featuring a modern sticky header, a 3D hero carousel,
 * and a data-driven, animated infinite scroll feed.
 */

import { router } from '../router.js';
import { getTrendingTvShows, getPopularTvShows, getTopRatedTvShows, getAiringTodayTvShows } from '../../lib/tmdb.js';
import { TvCard } from '../components/TvCard.js';
import { HeroCarousel, initHeroCarousel } from '../components/HeroCarousel.js';

// --- UI Helper Functions ---

function createTvShowShelf(title, shows, shelfId, type) {
  if (!shows || shows.length === 0) return '';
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
        ${shows.map(TvCard).join('')}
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

// --- Main Screen Component ---

function render() {
  // ✅ This new structure includes the modern, sticky header.
  const skeletonUI = `
    <div id="tv-screen-container" class="relative flex-1 pb-10 min-h-full w-full bg-primary overflow-x-hidden">
      
      <!-- 1. Decorative Background Image -->
      <div class="absolute top-0 left-0 w-full h-1/2 z-0">
        <img src="/assets/images/bg.png" alt="Abstract background" class="w-full h-full object-cover opacity-20" />
      </div>

      <!-- 2. Sticky "Glassmorphism" Header -->
      
      <header class="sticky top-0 left-0 w-full z-40 px-4 py-2 bg-transparent backdrop-blur-sm">
        <div class="flex justify-between items-center">
          
          <img class="w-36" src="/assets/images/logo-text.svg" alt="Muvee Logo" />
          
          <a href="#/search" class="text-white p-2 w-10 h-10 flex justify-center items-center rounded-full hover:bg-ratingBox transition-colors">
            <ion-icon name="search-outline" class="text-2xl"></ion-icon>
          </a>
        </div>
      </header>


      <!-- 3. Main Scrollable Content Area -->
      <main class="relative z-10">
        <!-- Hero Carousel Container -->
        <div class="px-4 mt-4">
          <div id="hero-container-tv">${createSkeletonHero()}</div>
        </div>

        <!-- TV Show Shelves Feed -->
        <div class="mt-8">
          <div id="tv-feed-content" class="scrollbar-hide">
            ${createSkeletonShelf('Loading TV Shows...')}
          </div>
          <div id="tv-page-loader" class="flex justify-center items-center h-20">
            <div class="w-8 h-8 border-4 border-ratingBox border-t-darkAccent rounded-full animate-spin"></div>
          </div>
        </div>
      </main>
    </div>
  `;
  return skeletonUI;
}

async function after_render() {
  const tvScreenContainer = document.getElementById('tv-screen-container');
  const heroContainer = document.getElementById('hero-container-tv');
  const feedContainer = document.getElementById('tv-feed-content');
  if (!tvScreenContainer || !heroContainer || !feedContainer) return;

  // Event delegation is now attached to the main container, which is great.
  tvScreenContainer.addEventListener('click', (event) => {
    const card = event.target.closest('.tv-card');
    if (card && card.dataset.contentId) {
      router.navigate(`/tv/${card.dataset.contentId}`);
    }
  });

  // --- CRITICAL PATH: Load Hero Content Immediately ---
  const heroShows = await getTrendingTvShows();
  if (heroShows && heroShows.length > 0) {
    heroContainer.innerHTML = HeroCarousel(heroShows);
    initHeroCarousel();
  }

  // --- DEFERRED PATH: Use requestIdleCallback for the rest of the feed ---
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(loadFeedContent);
  } else {
    setTimeout(loadFeedContent, 100);
  }

  async function loadFeedContent() {
    const shelfQueue = [
      { id: 'tv-shelf-1', title: 'Popular TV Shows', fetcher: getPopularTvShows, type: 'tv_popular' },
      { id: 'tv-shelf-2', title: 'Trending This Week', fetcher: getTrendingTvShows, type: 'tv_trending' },
      { id: 'tv-shelf-3', title: 'New Releases', fetcher: getAiringTodayTvShows, type: 'tv_airing_today' },
      { id: 'tv-shelf-4', title: 'Top Rated TV Shows', fetcher: getTopRatedTvShows, type: 'tv_top_rated' },
    ];

    let currentShelfIndex = 0;

    feedContainer.innerHTML = '';
    const firstShelf = shelfQueue[currentShelfIndex];
    const firstShelfShows = await firstShelf.fetcher();
    const firstShelfHTML = createTvShowShelf(firstShelf.title, firstShelfShows, firstShelf.id, firstShelf.type);
    feedContainer.insertAdjacentHTML('beforeend', firstShelfHTML);
    document.getElementById(firstShelf.id)?.classList.add('is-visible');
    currentShelfIndex++;

    const pageLoader = document.getElementById('tv-page-loader');
    if (!pageLoader) return;

    const pageObserver = new IntersectionObserver(async (entries) => {
      if (entries[0].isIntersecting) {
        if (currentShelfIndex >= shelfQueue.length) {
          pageLoader.style.display = 'none';
          pageObserver.disconnect();
          return;
        }
        const nextShelf = shelfQueue[currentShelfIndex];
        const shows = await nextShelf.fetcher();
        const newContentHTML = createTvShowShelf(nextShelf.title, shows, nextShelf.id, nextShelf.type);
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

export const TvScreen = {
  render,
  after_render,
  layout: 'AppShellLayout'
};
