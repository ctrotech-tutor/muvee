/**
 * @file GenreScreen.js
 * @description [FINAL, REFACTORED] A high-performance screen for browsing genres.
 * It features infinite scroll, sorting, and a sticky header, all managed within a
 * memory-safe lifecycle that prevents listener and observer leaks.
 */

import { getMoviesByGenre } from '../../lib/tmdb.js';
import { genreMap } from '../../lib/genres.js';
import { GridCard } from '../components/GridCard.js';

// --- [LIFECYCLE] AbortController for Event Listeners & Observers ---
let eventController;

// --- Constants for Robustness & Maintainability ---
const SORT_OPTIONS = {
  POPULARITY: 'popularity.desc',
  RATING: 'vote_average.desc',
  NEWEST: 'release_date.desc',
};

const CSS_CLASSES = {
  ACTIVE_SORT: 'active-sort',
  STICKY_HEADER: ['sticky', 'top-0', 'shadow-lg'],
};

// --- UI & State Components ---

function renderSkeleton() {
  const skeletonCard = `
    <div class="w-full animate-pulse">
      <div class="aspect-[2/3] bg-ratingBox rounded-lg"></div>
    </div>
  `;
  return Array(12).fill(skeletonCard).join('');
}

function renderError(message) {
  return `<div class="col-span-full text-center p-8 text-red-400">${message}</div>`;
}

function renderEmpty() {
  return `<div class="col-span-full text-center p-8 text-accentText">No movies found for this genre.</div>`;
}

// --- Screen Definition ---

function render(params) {
  const genreId = params?.id;
  const genreName = genreMap[genreId] || 'Unknown Genre';

  return `
    <div id="genre-screen-container" class="flex flex-col h-screen bg-primary overflow-hidden">
      <a href="#" onclick="event.preventDefault(); window.history.back();" class="absolute top-4 left-4 z-50 text-white bg-black/30 backdrop-blur-sm p-2 w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/50 transition-colors" aria-label="Go back">
        <ion-icon name="arrow-back-outline" class="text-2xl"></ion-icon>
      </a>

      <div id="scroll-container" class="flex-grow overflow-y-auto">
        <header id="genre-header" class="relative p-4 pt-20 text-white min-h-[220px] flex flex-col justify-end">
          <div id="genre-backdrop" class="absolute top-0 left-0 w-full h-full bg-gradient-to-t from-primary via-primary/70 to-transparent z-0 transition-opacity duration-500 ease-in-out"></div>
          <h1 id="genre-title" class="relative z-10 text-4xl font-bold">${genreName}</h1>
        </header>

        <div id="sort-bar" class="flex-shrink-0 flex items-center justify-center gap-4 px-2 py-3 bg-primary z-30 border-b border-ratingBox transition-shadow">
          <button data-sort="${SORT_OPTIONS.POPULARITY}" class="sort-button ${CSS_CLASSES.ACTIVE_SORT} text-sm font-semibold py-1 px-3 rounded-full transition-colors">Popularity</button>
          <button data-sort="${SORT_OPTIONS.RATING}" class="sort-button text-sm font-semibold py-1 px-3 rounded-full transition-colors">Rating</button>
          <button data-sort="${SORT_OPTIONS.NEWEST}" class="sort-button text-sm font-semibold py-1 px-3 rounded-full transition-colors">Newest</button>
        </div>
        
        <main id="genre-grid-container" class="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
          ${renderSkeleton()}
        </main>
        
        <div id="page-loader" class="flex justify-center items-center h-20">
          <div class="w-8 h-8 border-4 border-ratingBox border-t-darkAccent rounded-full animate-spin"></div>
        </div>
      </div>
    </div>
  `;
}

async function after_render(params) {
  const genreId = params?.id;
  if (!genreId || !genreMap[genreId]) {
    document.getElementById('genre-grid-container').innerHTML = renderError('Invalid genre specified.');
    document.getElementById('page-loader').style.display = 'none';
    return;
  }

  // --- LIFECYCLE: Create a new controller for this screen instance ---
  eventController = new AbortController();
  const { signal } = eventController;

  // --- DOM Element References ---
  const scrollContainer = document.getElementById('scroll-container');
  const gridContainer = document.getElementById('genre-grid-container');
  const pageLoader = document.getElementById('page-loader');
  const sortBar = document.getElementById('sort-bar');
  const genreHeader = document.getElementById('genre-header');
  const genreBackdrop = document.getElementById('genre-backdrop');

  // --- State Management ---
  let state = { currentPage: 1, isFetching: false, sortBy: SORT_OPTIONS.POPULARITY, movies: [] };
  let hasMorePages = true;

  // --- Core Fetch & Render Logic ---
  const fetchAndRenderPage = async (page, isNewSort = false) => {
    if (state.isFetching || (!isNewSort && !hasMorePages)) return;
    
    state.isFetching = true;
    pageLoader.style.visibility = 'visible';

    if (isNewSort) {
      state.movies = [];
      gridContainer.innerHTML = renderSkeleton();
      scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
    }

    try {
      const newMovies = await getMoviesByGenre(genreId, page, state.sortBy);

      if (newMovies.length === 0) {
        hasMorePages = false;
        pageLoader.style.display = 'none';
        if (page === 1) gridContainer.innerHTML = renderEmpty();
        return;
      }

      state.movies.push(...newMovies);
      gridContainer.innerHTML = state.movies.map(GridCard).join('');

      if (page === 1) {
        const firstMovieWithBackdrop = state.movies.find(m => m.backdropUrl?.startsWith('http'));
        if (firstMovieWithBackdrop) {
          genreBackdrop.style.backgroundImage = `url(${firstMovieWithBackdrop.backdropUrl})`;
        }
      }
      state.currentPage++;
    } catch (error) {
      console.error(`Failed to fetch genre data:`, error);
      hasMorePages = false;
      pageLoader.style.display = 'none';
      gridContainer.innerHTML = renderError('Could not load movies.');
    } finally {
      state.isFetching = false;
      if (hasMorePages) pageLoader.style.visibility = 'hidden';
    }
  };

  // --- Event Handler Functions ---
  const handleSortClick = (event) => {
    const button = event.target.closest('.sort-button');
    if (!button || button.classList.contains(CSS_CLASSES.ACTIVE_SORT)) return;

    sortBar.querySelector(`.${CSS_CLASSES.ACTIVE_SORT}`)?.classList.remove(CSS_CLASSES.ACTIVE_SORT);
    button.classList.add(CSS_CLASSES.ACTIVE_SORT);

    state.sortBy = button.dataset.sort;
    state.currentPage = 1;
    hasMorePages = true;
    pageLoader.style.display = 'flex';

    fetchAndRenderPage(1, true);
  };

  // --- Event Listeners & Observers Setup ---
  sortBar.addEventListener('click', handleSortClick, { signal });

  const scrollObserver = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && hasMorePages) {
      fetchAndRenderPage(state.currentPage);
    }
  }, { root: scrollContainer, rootMargin: '400px' });
  scrollObserver.observe(pageLoader);

  const stickyObserver = new IntersectionObserver((entries) => {
    const [entry] = entries;
    sortBar.classList.toggle('sticky', !entry.isIntersecting);
    sortBar.classList.toggle('top-0', !entry.isIntersecting);
    sortBar.classList.toggle('shadow-lg', !entry.isIntersecting);
  }, { root: scrollContainer, threshold: 0.1 });
  stickyObserver.observe(genreHeader);

  // --- LIFECYCLE: Register observers for cleanup ---
  signal.addEventListener('abort', () => {
    scrollObserver.disconnect();
    stickyObserver.disconnect();
  });

  // --- Initialization ---
  fetchAndRenderPage(1, true);
}

/**
 * [LIFECYCLE] Cleanup function called by the router before navigating away.
 */
function cleanup() {
  if (eventController) {
    eventController.abort();
    console.log("GenreScreen cleaned up: All listeners and observers removed.");
  }
}

export const GenreScreen = {
  render,
  after_render,
  cleanup,
  layout: 'NoLayout'
};
