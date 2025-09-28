/**
 * @file GridScreen.js
 * @description [FINAL, REFACTORED] A single, smart, and high-performance screen for "View All" pages.
 * It is now fully memory-safe, uses a more robust infinite scroll, and integrates perfectly
 * with the modern layout and routing system.
 */

import { getPopularMovies, getTopRatedMovies, getUpcomingMovies, getNowPlayingMovies, getPopularTvShows, getTopRatedTvShows, getAiringTodayTvShows, getTrendingTvShows } from '../../lib/tmdb.js';
import { GridCard } from '../components/GridCard.js';

// --- [LIFECYCLE] AbortController for Event Listeners & Observers ---
let eventController;

// --- 1. The "Brain": Configuration Map ---
export const gridConfig = {
  popular: { title: 'Popular Movies', fetcher: getPopularMovies, type: 'movie' },
  top_rated: { title: 'Top Rated Movies', fetcher: getTopRatedMovies, type: 'movie' },
  upcoming: { title: 'Upcoming Movies', fetcher: getUpcomingMovies, type: 'movie' },
  now_playing: { title: 'Now Playing Movies', fetcher: getNowPlayingMovies, type: 'movie' },
  tv_popular: { title: 'Popular TV Shows', fetcher: getPopularTvShows, type: 'tv' },
  tv_top_rated: { title: 'Top Rated TV Shows', fetcher: getTopRatedTvShows, type: 'tv' },
  tv_trending: { title: 'Trending TV Shows', fetcher: getTrendingTvShows, type: 'tv' },
  tv_airing_today: { title: 'Airing Today', fetcher: getAiringTodayTvShows, type: 'tv' },
};

// --- 2. UI/UX: Robust State Rendering ---

function renderSkeleton() {
  const skeletonCard = `<div class="w-full animate-pulse"><div class="aspect-[2/3] bg-ratingBox rounded-lg"></div></div>`;
  return Array(15).fill(skeletonCard).join('');
}

function renderError(message) {
  return `
    <div class="text-center p-8 text-red-400 col-span-full">
      <p>${message}</p>
      <button id="retry-button" class="mt-4 bg-darkAccent text-white font-bold py-2 px-4 rounded-lg hover:opacity-80 transition-opacity">Retry</button>
    </div>
  `;
}

function renderEmpty() {
  return `<div class="text-center p-8 text-accentText col-span-full">No items found for this category.</div>`;
}

// --- 3. Main Screen Definition ---

function render() {
  // The HeaderLayout provides the header. This component just provides the content area.
  return `
    <div id="screen-root" class="p-4">
      <main id="grid-container" class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
        ${renderSkeleton()}
      </main>
      <div id="page-loader" class="flex justify-center items-center h-20">
        <div class="w-8 h-8 border-4 border-ratingBox border-t-darkAccent rounded-full animate-spin"></div>
      </div>
    </div>
  `;
}

async function after_render(params) {
  const type = params?.type;
  const config = gridConfig[type];

  // --- LIFECYCLE: Create a new controller for this screen instance ---
  eventController = new AbortController();
  const { signal } = eventController;

  // --- DOM & Config Validation ---
  const gridContainer = document.getElementById('grid-container');
  const pageLoader = document.getElementById('page-loader');

  if (!gridContainer || !pageLoader) return;

  if (!config) {
    gridContainer.innerHTML = renderError(`Unknown category: "${type}"`);
    pageLoader.style.display = 'none';
    return;
  }

  // --- State Management ---
  let currentPage = 1;
  let isFetching = false;
  let hasMorePages = true;

  // --- Core Fetch & Render Logic ---
  const fetchPage = async (page) => {
    if (isFetching || !hasMorePages) return;
    
    isFetching = true;
    pageLoader.style.visibility = 'visible';

    try {
      const items = await config.fetcher(page);

      if (page === 1) gridContainer.innerHTML = '';

      if (items.length === 0) {
        hasMorePages = false;
        pageLoader.style.display = 'none';
        if (page === 1) gridContainer.innerHTML = renderEmpty();
        return;
      }

      const itemsHTML = items.map(item => GridCard(item, config.type)).join('');
      gridContainer.insertAdjacentHTML('beforeend', itemsHTML);
      currentPage++;
    } catch (error) {
      console.error(`Failed to fetch page ${page} for ${type}:`, error);
      if (page === 1) {
        gridContainer.innerHTML = renderError('Could not load items. Please check your connection.');
      }
      hasMorePages = false;
      pageLoader.style.display = 'none';
    } finally {
      isFetching = false;
      if (!hasMorePages) pageLoader.style.visibility = 'hidden';
    }
  };

  // --- Event Listeners & Observers ---

  // DELEGATED RETRY: Single listener for the entire component life.
  gridContainer.addEventListener('click', (event) => {
    if (event.target.id === 'retry-button') {
      gridContainer.innerHTML = renderSkeleton();
      hasMorePages = true;
      fetchPage(1);
    }
  }, { signal });

  // ROBUST OBSERVER: Root is null (viewport).
  const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && hasMorePages) {
      fetchPage(currentPage);
    }
  }, { root: null, rootMargin: '400px' });
  observer.observe(pageLoader);

  // LIFECYCLE: Register observer for cleanup.
  signal.addEventListener('abort', () => observer.disconnect());

  // --- Initialization ---
  fetchPage(1);
}

/**
 * [LIFECYCLE] Cleanup function called by the router before navigating away.
 */
function cleanup() {
  if (eventController) {
    eventController.abort();
    console.log("GridScreen cleaned up: All listeners and observers removed.");
  }
}

export const GridScreen = {
  render,
  after_render,
  cleanup,
  layout: 'HeaderLayout'
};
