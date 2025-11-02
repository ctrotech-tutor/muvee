/**
 * @file SearchScreen.js
 * @description [FINAL, SIMPLIFIED & ROBUST] A self-contained search component
 * that handles state internally without relying on URL changes for searches.
 * This provides a stable, classic SPA experience.
 */

import { router } from '../router.js'; // Only used for navigation away from the page
import { debounceAsync } from '../../lib/utils.js';
import { getTrendingAll, searchContent } from '../../lib/tmdb.js';
import { genreMap } from '../../lib/genres.js';
import { SearchCard } from '../components/SearchCard.js';

// --- Abort Controllers for Cleanup ---
let eventController;
let mainSearchAbortController;
let suggestionsAbortController;

// --- UI Helper Functions (Skeletons, States) ---

function renderDiscoverySkeleton() {
  return `
    <div class="p-4 animate-pulse">
      <div class="h-7 w-40 bg-zinc-800 rounded-md mb-4"></div>
      <div class="flex space-x-4 overflow-hidden">
        ${Array(5).fill('<div class="w-32 h-56 bg-zinc-800 rounded-lg flex-shrink-0"></div>').join('')}
      </div>
      <div class="h-7 w-48 bg-zinc-800 rounded-md mt-8 mb-4"></div>
      <div class="grid grid-cols-2 gap-3">
        ${Array(6).fill('<div class="h-16 bg-zinc-800 rounded-lg"></div>').join('')}
      </div>
    </div>
  `;
}

function renderResultsSkeleton() {
  return `
    <div class="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4 animate-pulse">
      ${Array(15).fill('<div class="aspect-[2/3] w-full bg-zinc-800 rounded-lg"></div>').join('')}
    </div>
  `;
}

const createNoResultsState = (query) => `
  <div class="text-center p-8 mt-10">
    <svg class="w-20 h-20 text-zinc-700 mb-4 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
    <h2 class="text-xl font-bold text-white mt-4">No Results Found</h2>
    <p class="text-zinc-400 mt-2">We couldn't find anything for "${query}".</p>
  </div>
`;

const renderErrorState = (message) => `
  <div class="text-center p-8 mt-10 text-red-400">
    <p>${message}</p>
  </div>
`;

// --- Main Screen Component ---

function render() {
  // The initial HTML structure. It's always the same on first load.
  return `
    <div id="screen-root" class="flex flex-col min-h-full bg-black text-zinc-300">
      <!-- Sticky Search Header -->
      <header class="flex-shrink-0 flex items-center p-2 bg-zinc-900/80 backdrop-blur-sm gap-2 sticky top-0 z-40 border-b border-zinc-800">
        <div class="flex-grow relative">
          <!-- Search Input Container -->
          <div class="flex items-center bg-zinc-800 rounded-full px-4 py-2 w-full relative z-10">
            <svg class="w-5 h-5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            <input id="search-input" type="search" placeholder="Search movies and TV shows..." class="ml-3 w-full bg-transparent text-zinc-100 focus:outline-none" autofocus autocomplete="off" />
            <button id="clear-btn" class="absolute right-3 text-zinc-500 p-1 hidden"><svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg></button>
          </div>
          <!-- Suggestions Dropdown -->
          <div id="suggestions-dropdown" class="hidden absolute top-full left-0 right-0 mt-2 bg-zinc-800 rounded-lg shadow-lg overflow-hidden z-50"></div>
        </div>
        <!-- Action Buttons Container -->
        <div id="action-buttons" class="flex items-center">
          <button id="cancel-btn" class="text-zinc-300 font-semibold px-2">Cancel</button>
          <button id="search-btn" class="hidden text-blue-500 font-bold px-2">Search</button>
        </div>
      </header>
      <div id="filter-bar-container"></div>
      <main id="search-content-container" class="flex-grow"></main>
    </div>
  `;
}

async function executeSearch(query, container, filterContainer) {
  // Abort any previous search to prevent race conditions
  if (mainSearchAbortController) mainSearchAbortController.abort();
  mainSearchAbortController = new AbortController();

  // Show loading skeleton while we fetch
  container.innerHTML = renderResultsSkeleton();
  filterContainer.innerHTML = ''; // Clear old filters

  try {
    const results = await searchContent(query, { signal: mainSearchAbortController.signal });

    if (results.length === 0) {
      container.innerHTML = createNoResultsState(query);
      return;
    }

    // Render filter buttons
    const movieCount = results.filter(r => r.media_type === 'movie').length;
    const tvCount = results.filter(r => r.media_type === 'tv').length;
    filterContainer.innerHTML = `
      <div class="p-2 flex items-center justify-center gap-3 bg-black/30 border-b border-zinc-800">
        <button data-filter="all" class="filter-btn active-filter">All <span class="filter-count">${results.length}</span></button>
        ${movieCount > 0 ? `<button data-filter="movie" class="filter-btn">Movies <span class="filter-count">${movieCount}</span></button>` : ''}
        ${tvCount > 0 ? `<button data-filter="tv" class="filter-btn">TV Shows <span class="filter-count">${tvCount}</span></button>` : ''}
      </div>
    `;

    // Function to render the results based on the active filter
    const renderFilteredResults = (filterType = 'all') => {
      const filtered = results.filter(item => filterType === 'all' || item.media_type === filterType);
      if (filtered.length > 0) {
        container.innerHTML = `
          <h2 class="px-4 pt-4 text-xl font-bold text-white">Results for "${query}"</h2>
          <div class="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
            ${filtered.map(item => SearchCard(item)).join('')}
          </div>
        `;
      } else {
        container.innerHTML = createNoResultsState(query);
      }
    };

    // Initial render with "all" filter
    renderFilteredResults('all');

    // Add event listener for the new filter buttons
    filterContainer.addEventListener('click', (e) => {
      const button = e.target.closest('.filter-btn');
      if (!button) return;

      // Update active state on buttons
      filterContainer.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active-filter'));
      button.classList.add('active-filter');

      // Re-render the results with the new filter
      renderFilteredResults(button.dataset.filter);
    });

  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('Search failed:', error);
      container.innerHTML = renderErrorState('Error fetching results. Please check your connection or API key.');
    }
  }
}

async function showDiscovery(container) {
  container.innerHTML = renderDiscoverySkeleton();
  try {
    const trendingItems = await getTrendingAll();
    const topGenres = Object.entries(genreMap).slice(0, 10);
    container.innerHTML = `
      <div class="p-4">
        <h2 class="text-xl font-bold text-white mb-4">Trending Now</h2>
        <div class="flex space-x-4 overflow-x-auto pb-4 -mb-4">
          ${trendingItems.slice(0, 10).map(item => SearchCard(item)).join('')}
        </div>
        <h2 class="text-xl font-bold text-white mt-8 mb-4">Browse by Genre</h2>
        <div class="grid grid-cols-2 gap-3">
          ${topGenres.map(([id, name]) => `<a href="#/genre/${id}" class="flex items-center justify-center text-center h-16 p-2 bg-zinc-800 rounded-lg text-white font-bold hover:bg-zinc-700 transition-colors">${name}</a>`).join('')}
        </div>
      </div>`;
  } catch (error) {
    console.error('Discovery fetch failed:', error);
    container.innerHTML = renderErrorState('Could not load discovery content.');
  }
}

async function after_render() {
  eventController = new AbortController();
  const { signal } = eventController;

  const searchInput = document.getElementById('search-input');
  const contentContainer = document.getElementById('search-content-container');
  const filterContainer = document.getElementById('filter-bar-container');
  const suggestionsDropdown = document.getElementById('suggestions-dropdown');
  const clearBtn = document.getElementById('clear-btn');
  const cancelBtn = document.getElementById('cancel-btn');
  const searchBtn = document.getElementById('search-btn');

  const hideSuggestions = () => suggestionsDropdown.classList.add('hidden');

  const getSuggestions = debounceAsync(async (query) => {
    if (suggestionsAbortController) suggestionsAbortController.abort();
    suggestionsAbortController = new AbortController();
    try {
      const results = await searchContent(query, { signal: suggestionsAbortController.signal });
      const top5 = results.slice(0, 5);
      if (top5.length > 0) {
        suggestionsDropdown.innerHTML = top5.map(item => `
          <a href="#/${item.media_type}/${item.id}" class="suggestion-item flex items-center gap-3 p-3 hover:bg-zinc-700 transition-colors">
            <img src="${item.posterUrl}" class="w-10 h-14 object-cover rounded-md bg-zinc-700 flex-shrink-0" alt="${item.title}">
            <div><p class="font-bold text-white truncate">${item.title}</p><p class="text-sm text-zinc-400">${item.releaseDate?.split('-')[0] || ''}</p></div>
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
  const handleSearchTrigger = () => {
    hideSuggestions();
    const query = searchInput.value.trim();
    if (query) {
      // **THE SIMPLIFIED PART**: Directly call executeSearch instead of navigating
      executeSearch(query, contentContainer, filterContainer);
    }
  };

  cancelBtn.addEventListener('click', () => window.history.back(), { signal });
  searchBtn.addEventListener('click', handleSearchTrigger, { signal });
  
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
    searchInput.dispatchEvent(new Event('input'));
    hideSuggestions();
    filterContainer.innerHTML = ''; // Clear filters
    showDiscovery(contentContainer); // Show the initial discovery view
  }, { signal });

  document.addEventListener('click', (e) => { if (!searchInput.closest('.relative').contains(e.target)) hideSuggestions(); }, { signal });

  searchInput.addEventListener('keyup', (e) => {
    if (e.key === 'Enter') {
      handleSearchTrigger();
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
    if (query.length > 1) {
      getSuggestions(query);
    } else {
      hideSuggestions();
    }
  }, { signal });

  // --- Initial State ---
  // On first load, always show the discovery view.
  showDiscovery(contentContainer);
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
