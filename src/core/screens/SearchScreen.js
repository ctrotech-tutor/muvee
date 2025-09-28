/**
 * @file SearchScreen.js
 * @description [FINAL, STANDARD VERSION] A production-grade search hub with an
 * explicit search trigger and a super-robust, "as-you-type" suggestion dropdown.
 */

import { router } from '../router.js';
import { debounceAsync } from '../../lib/utils.js';
import { getTrendingAll, searchContent } from '../../lib/tmdb.js';
import { genreMap } from '../../lib/genres.js';
import { SearchCard } from '../components/SearchCard.js';

// --- [LIFECYCLE] AbortControllers ---
let eventController;
let mainSearchAbortController;
let suggestionsAbortController;

// --- UI Helper Functions ---

function renderDiscoverySkeleton() {
  return `
    <div class="p-4 animate-pulse">
      <div class="h-7 w-40 bg-ratingBox rounded-md mb-4"></div>
      <div class="flex space-x-4 overflow-hidden">
        ${Array(3).fill('<div class="w-32 h-56 bg-ratingBox rounded-lg flex-shrink-0"></div>').join('')}
      </div>
      <div class="h-7 w-48 bg-ratingBox rounded-md mt-8 mb-4"></div>
      <div class="grid grid-cols-2 gap-3">
        ${Array(6).fill('<div class="h-12 bg-ratingBox rounded-lg"></div>').join('')}
      </div>
    </div>
  `;
}

function renderResultsSkeleton() {
  return `
    <div class="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 animate-pulse">
      ${Array(10).fill('<div class="aspect-[2/3] w-full bg-ratingBox rounded-lg"></div>').join('')}
    </div>
  `;
}

const createNoResultsState = (query) => `
  <div class="text-center p-8 mt-10">
    <ion-icon name="sad-outline" class="text-7xl text-white/20 mb-4"></ion-icon>
    <h2 class="text-xl font-bold text-white mt-4">No Results Found</h2>
    <p class="text-text mt-2">We couldn't find anything matching "${query}".</p>
  </div>
`;

// --- Main Screen Component ---

function render(params) {
  return `
    <div id="screen-root" class="flex flex-col min-h-full bg-primary text-text">
      <!-- Sticky Search Header -->
      <header class="flex-shrink-0 flex items-center p-2 bg-primary/90 backdrop-blur-sm gap-2 sticky top-0 z-40 border-b border-ratingBox/50">
        
        <div class="flex-grow relative">
          <!-- Search Input Container -->
          <div class="flex items-center bg-searchBar rounded-full px-4 py-2 w-full relative z-10">
            <ion-icon name="search" class="text-darkAccent text-xl"></ion-icon>
            <input id="search-input" type="search" placeholder="Search movies and TV shows..." class="ml-3 w-full bg-transparent text-secondaryText focus:outline-none" autofocus autocomplete="off" />
            <button id="clear-btn" class="absolute right-3 text-accentText p-1 hidden"><ion-icon name="close-circle-outline" class="text-xl"></ion-icon></button>
          </div>

          <!-- Suggestions Dropdown -->
          <div id="suggestions-dropdown" class="hidden absolute top-full left-0 right-0 mt-2 bg-secondary rounded-lg shadow-lg overflow-hidden z-50"></div>
        </div>

        <!-- Action Buttons Container -->
        <div id="action-buttons" class="flex items-center">
          <button id="cancel-btn" class="text-darkAccent font-semibold px-2">Cancel</button>
          <button id="search-btn" class="hidden text-darkAccent font-bold px-2">Search</button>
        </div>

      </header>

      <div id="filter-bar-container"></div>
      <main id="search-content-container" class="flex-grow"></main>
    </div>
  `;
}

async function executeSearch(params, container, filterContainer) {
  const query = params?.q;
  const filterType = params?.type || 'all';
  if (!query) return;

  if (mainSearchAbortController) mainSearchAbortController.abort();
  mainSearchAbortController = new AbortController();

  try {
    const results = await searchContent(query, { signal: mainSearchAbortController.signal });

    if (results.length === 0) {
      container.innerHTML = createNoResultsState(decodeURIComponent(query));
      return;
    }

    const movieCount = results.filter(r => r.media_type === 'movie').length;
    const tvCount = results.filter(r => r.media_type === 'tv').length;

    filterContainer.innerHTML = `
      <div class="p-2 flex items-center justify-center gap-3 bg-primary border-b border-ratingBox/50">
        <button data-filter="all" class="filter-btn ${filterType === 'all' ? 'active-filter' : ''}">All <span class="filter-count">${results.length}</span></button>
        ${movieCount > 0 ? `<button data-filter="movie" class="filter-btn ${filterType === 'movie' ? 'active-filter' : ''}">Movies <span class="filter-count">${movieCount}</span></button>` : ''}
        ${tvCount > 0 ? `<button data-filter="tv" class="filter-btn ${filterType === 'tv' ? 'active-filter' : ''}">TV Shows <span class="filter-count">${tvCount}</span></button>` : ''}
      </div>
    `;

    const filteredResults = results.filter(item => filterType === 'all' || item.media_type === filterType);

    if (filteredResults.length > 0) {
      container.innerHTML = `
        <h2 class="px-4 pt-4 text-xl font-bold text-white">Results for "${decodeURIComponent(query)}"</h2>
        <div class="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
          ${filteredResults.map(item => SearchCard(item)).join('')}
        </div>
      `;
    } else {
      container.innerHTML = createNoResultsState(decodeURIComponent(query));
    }
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('Search failed:', error);
      container.innerHTML = `<p class="text-center text-red-400 p-8">Error fetching results.</p>`;
    }
  }
}

async function after_render(params) {
  eventController = new AbortController();
  const { signal } = eventController;

  const searchInput = document.getElementById('search-input');
  const contentContainer = document.getElementById('search-content-container');
  const filterContainer = document.getElementById('filter-bar-container');
  const suggestionsDropdown = document.getElementById('suggestions-dropdown');
  const clearBtn = document.getElementById('clear-btn');
  const cancelBtn = document.getElementById('cancel-btn');
  const searchBtn = document.getElementById('search-btn');

  if (!searchInput || !contentContainer || !suggestionsDropdown || !clearBtn || !cancelBtn || !searchBtn || !filterContainer) return;

  // --- Main Search Logic ---
  const triggerSearch = () => {
    hideSuggestions();
    const query = searchInput.value.trim();
    if (query) router.navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  // --- Suggestions Logic ---
  let activeSuggestionIndex = -1;
  const hideSuggestions = () => {
    suggestionsDropdown.classList.add('hidden');
    activeSuggestionIndex = -1;
  };

  const getSuggestions = debounceAsync(async (query) => {
    if (suggestionsAbortController) suggestionsAbortController.abort();
    suggestionsAbortController = new AbortController();
    try {
      const results = await searchContent(query, { signal: suggestionsAbortController.signal });
      const top5 = results.slice(0, 5);
      if (top5.length > 0) {
        suggestionsDropdown.innerHTML = top5.map(item => `
          <a href="#/${item.media_type}/${item.id}" class="suggestion-item flex items-center gap-3 p-3 hover:bg-ratingBox transition-colors">
            <img src="${item.posterUrl}" class="w-10 h-14 object-cover rounded-md bg-ratingBox flex-shrink-0">
            <div><p class="font-bold text-white truncate">${item.title}</p><p class="text-sm text-accentText">${item.releaseDate?.split('-')[0] || ''}</p></div>
          </a>`).join('');
        suggestionsDropdown.classList.remove('hidden');
      } else {
        hideSuggestions();
      }
    } catch (error) {
      if (error.name !== 'AbortError') console.error("Suggestion fetch failed:", error);
      hideSuggestions();
    }
  }, 300);

  // --- Event Listeners ---
  cancelBtn.addEventListener('click', () => window.history.back(), { signal });
  searchBtn.addEventListener('click', triggerSearch, { signal });
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
    searchInput.dispatchEvent(new Event('input'));
    hideSuggestions();
  }, { signal });
  document.addEventListener('click', (e) => { if (!searchInput.contains(e.target) && !suggestionsDropdown.contains(e.target)) hideSuggestions(); }, { signal });

  searchInput.addEventListener('keyup', (e) => {
    const items = suggestionsDropdown.querySelectorAll('.suggestion-item');
    if (e.key === 'Enter') {
      if (activeSuggestionIndex > -1 && items[activeSuggestionIndex]) items[activeSuggestionIndex].click();
      else triggerSearch();
    } else if (e.key === 'ArrowDown') {
      if (activeSuggestionIndex < items.length - 1) {
        activeSuggestionIndex++;
        items.forEach(item => item.classList.remove('bg-ratingBox'));
        items[activeSuggestionIndex].classList.add('bg-ratingBox');
      }
    } else if (e.key === 'ArrowUp') {
      if (activeSuggestionIndex > 0) {
        activeSuggestionIndex--;
        items.forEach(item => item.classList.remove('bg-ratingBox'));
        items[activeSuggestionIndex].classList.add('bg-ratingBox');
      }
    } else if (e.key === 'Escape') {
      hideSuggestions();
    }
  }, { signal });

  searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim();
    const hasText = query.length > 0;
    clearBtn.classList.toggle('hidden', !hasText);
    searchBtn.classList.toggle('hidden', !hasText);
    cancelBtn.classList.toggle('hidden', hasText);
    if (query.length > 1) getSuggestions(query);
    else hideSuggestions();
  }, { signal });

  filterContainer.addEventListener('click', (e) => {
    const button = e.target.closest('.filter-btn');
    if (!button) return;
    const newFilter = button.dataset.filter;
    const currentQuery = searchInput.value.trim();
    if (currentQuery) router.navigate(`/search?q=${encodeURIComponent(currentQuery)}&type=${newFilter}`);
  }, { signal });

  // --- URL-DRIVEN LOGIC ---
  const query = params?.q;
  if (query) {
    searchInput.value = decodeURIComponent(query);
    searchInput.dispatchEvent(new Event('input'));
    contentContainer.innerHTML = renderResultsSkeleton();
    executeSearch(params, contentContainer, filterContainer);
  } else {
    contentContainer.innerHTML = renderDiscoverySkeleton();
    try {
      const trendingItems = await getTrendingAll({ signal });
      const topGenres = Object.entries(genreMap).slice(0, 10);
      contentContainer.innerHTML = `
        <div class="p-4">
          <h2 class="text-xl font-bold text-white mb-4">Trending Now</h2>
          <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide">
            ${trendingItems.slice(0, 10).map(item => SearchCard(item)).join('')}
          </div>
          <h2 class="text-xl font-bold text-white mt-6 mb-4">Browse by Genre</h2>
          <div class="grid grid-cols-2 gap-3">
            ${topGenres.map(([id, name]) => `<a href="#/genre/${id}" class="flex items-center justify-center text-center h-16 p-2 bg-ratingBox rounded-lg text-white font-bold hover:bg-darkAccent transition-colors">${name}</a>`).join('')}
          </div>
        </div>`;
    } catch (error) {
      if (error.name !== 'AbortError') contentContainer.innerHTML = `<p class="text-center text-red-400 p-8">Could not load discovery content.</p>`;
    }
  }
}

function cleanup() {
  if (eventController) eventController.abort();
  if (mainSearchAbortController) mainSearchAbortController.abort();
  if (suggestionsAbortController) suggestionsAbortController.abort();
  console.log("SearchScreen cleaned up: All listeners and pending searches aborted.");
}

export const SearchScreen = {
  render,
  after_render,
  cleanup,
  layout: 'AppShellLayout'
};
