/**
 * @file WatchlistScreen.js
 * @description [FINAL, PRODUCTION-GRADE] A real-time, memory-safe screen for the user's watchlist.
 * Features a modern, native-app-like UI with a sticky header, single smooth scroll,
 * dual view modes, and a fully functional, event-delegated filtering system.
 */

import { auth, db, collection, onSnapshot } from '../../lib/firebase.js';
import { GridCard, ListCard } from '../components/GridCard.js';
import { openDrawer } from '../components/Drawer.js';

// --- [LIFECYCLE] AbortController and Unsubscribers ---
let eventController;
let unsubscribeMovies = () => {};
let unsubscribeTv = () => {};

// --- Screen State (managed within the component lifecycle) ---
let state = {
  fullWatchlist: [],
  viewMode: 'grid',
  sortBy: 'dateAdded_desc',
  filterByGenre: 'all',
  uniqueGenres: [],
};

// --- UI & State Components ---

function renderSkeleton() {
  const skeletonCard = `<div class="w-full animate-pulse"><div class="aspect-[2/3] bg-ratingBox rounded-lg"></div></div>`;
  return Array(12).fill(skeletonCard).join('');
}

function renderEmptyState() {
  return `
    <div class="col-span-full flex flex-col items-center justify-center text-center text-accentText p-8 mt-16">
      <ion-icon name="bookmark-outline" class="text-7xl text-white/20 mb-4"></ion-icon>
      <h2 class="text-xl font-bold text-white">Your Watchlist is Empty</h2>
      <p class="mt-2 max-w-xs">Tap the bookmark icon on any movie or TV show to save it here.</p>
      <a href="#/home" class="mt-8 bg-darkAccent text-white font-bold px-6 py-3 rounded-full hover:scale-105 transition-transform shadow-lg shadow-darkAccent/20">
        Browse Content
      </a>
    </div>
  `;
}

function renderErrorState(message) {
  return `
    <div class="col-span-full flex flex-col items-center justify-center text-center text-accentText p-8 mt-16">
      <ion-icon name="cloud-offline-outline" class="text-7xl text-white/20 mb-4"></ion-icon>
      <h2 class="text-xl font-bold text-white">Something Went Wrong</h2>
      <p class="mt-2 max-w-xs">${message}</p>
      <button id="retry-watchlist-fetch" class="mt-8 bg-darkAccent text-white font-bold px-6 py-3 rounded-full hover:scale-105 transition-transform shadow-lg shadow-darkAccent/20">
        Retry
      </button>
    </div>
  `;
}

// --- Core Render Logic ---

function renderWatchlist() {
  const gridContainer = document.getElementById('watchlist-grid');
  const countElement = document.getElementById('watchlist-count');
  if (!gridContainer || !countElement) return;

  countElement.textContent = `${state.fullWatchlist.length}`;

  let contentToRender = [...state.fullWatchlist];

  if (state.filterByGenre !== 'all') {
    contentToRender = contentToRender.filter(item => item.genres.some(g => g.id == state.filterByGenre));
  }

  contentToRender.sort((a, b) => {
    switch (state.sortBy) {
      case 'releaseDate_desc': return new Date(b.releaseDate) - new Date(a.releaseDate);
      case 'rating_desc': return b.rating - a.rating;
      default: return b.dateAdded - a.dateAdded;
    }
  });

  if (contentToRender.length === 0) {
    gridContainer.innerHTML = state.fullWatchlist.length > 0
      ? `<p class="col-span-full text-center mt-10 text-accentText">No items match your current filters.</p>`
      : renderEmptyState();
    return;
  }

  const cardRenderer = state.viewMode === 'grid' ? GridCard : ListCard;
  gridContainer.innerHTML = contentToRender.map(item => cardRenderer(item, item.type)).join('');
}

// --- Screen Definition ---

function render() {
  const initialViewMode = localStorage.getItem('watchlist_view_mode') || 'grid';
  return `
    <div id="screen-root" class="flex flex-col min-h-full bg-primary">
      <header class="flex-shrink-0 flex items-center justify-between px-4 py-2 bg-primary/90 backdrop-blur-sm sticky top-0 z-40 border-b border-ratingBox/50">
        <h1 class="text-lg font-bold text-white flex items-center gap-2">
          My Watchlist
          <span id="watchlist-count" class="text-xs font-bold text-accentText bg-ratingBox px-2 py-0.5 rounded-full">...</span>
        </h1>
        <div class="flex items-center gap-1">
          <button id="filter-btn" class="text-white p-2 w-10 h-10 flex justify-center items-center rounded-full hover:bg-ratingBox transition-colors" aria-label="Filter and Sort"><ion-icon name="options-outline" class="text-xl"></ion-icon></button>
          <button id="view-toggle-btn" class="text-white p-2 w-10 h-10 flex justify-center items-center rounded-full hover:bg-ratingBox transition-colors" aria-label="Toggle View"><ion-icon name="${initialViewMode === 'grid' ? 'list-outline' : 'grid-outline'}" class="text-xl"></ion-icon></button>
        </div>
      </header>
      <main id="watchlist-grid" class="flex-grow p-4 ${initialViewMode === 'grid' ? 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4' : 'flex flex-col gap-3'}">
        ${renderSkeleton()}
      </main>
    </div>
  `;
}

async function after_render() {
  eventController = new AbortController();
  const { signal } = eventController;
  state = {
    fullWatchlist: [],
    viewMode: localStorage.getItem('watchlist_view_mode') || 'grid',
    sortBy: 'dateAdded_desc',
    filterByGenre: 'all',
    uniqueGenres: [],
  };

  const gridContainer = document.getElementById('watchlist-grid');
  const viewToggleBtn = document.getElementById('view-toggle-btn');
  const filterBtn = document.getElementById('filter-btn');

  if (!gridContainer || !viewToggleBtn || !filterBtn) return;

  const user = auth.currentUser;
  if (!user) {
    gridContainer.innerHTML = `<p class="text-center mt-20 text-accentText">Please log in to see your watchlist.</p>`;
    return;
  }

  const combineAndRender = (source) => {
    state.fullWatchlist = [...source.movies, ...source.tv];
    state.uniqueGenres = [...new Set(state.fullWatchlist.flatMap(m => m.genres.map(g => JSON.stringify(g))))].map(s => JSON.parse(s));
    renderWatchlist();
  };

  const setupFirestoreListeners = () => {
    let movieWatchlist = [];
    let tvWatchlist = [];
    const handleSnapshotError = (error) => {
      console.error("Firestore Snapshot Error:", error);
      cleanup();
      gridContainer.innerHTML = renderErrorState("Couldn't connect to your watchlist.");
    };

    const movieColRef = collection(db, 'users', user.uid, 'movie_watchlist');
    unsubscribeMovies = onSnapshot(movieColRef, (snapshot) => {
      movieWatchlist = snapshot.docs.map(doc => ({ ...doc.data(), type: 'movie', dateAdded: doc.data().dateAdded?.toDate() || new Date(0) }));
      combineAndRender({ movies: movieWatchlist, tv: tvWatchlist });
    }, handleSnapshotError);

    const tvColRef = collection(db, 'users', user.uid, 'tv_watchlist');
    unsubscribeTv = onSnapshot(tvColRef, (snapshot) => {
      tvWatchlist = snapshot.docs.map(doc => ({ ...doc.data(), type: 'tv', dateAdded: doc.data().dateAdded?.toDate() || new Date(0) }));
      combineAndRender({ movies: movieWatchlist, tv: tvWatchlist });
    }, handleSnapshotError);
  };

  setupFirestoreListeners();

  viewToggleBtn.addEventListener('click', () => {
    state.viewMode = state.viewMode === 'grid' ? 'list' : 'grid';
    localStorage.setItem('watchlist_view_mode', state.viewMode);
    viewToggleBtn.querySelector('ion-icon').setAttribute('name', state.viewMode === 'grid' ? 'list-outline' : 'grid-outline');
    gridContainer.className = `flex-grow p-4 ${state.viewMode === 'grid' ? 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4' : 'flex flex-col gap-3'}`;
    renderWatchlist();
  }, { signal });

  filterBtn.addEventListener('click', () => {
    const drawerContentHTML = `
        <div class="flex flex-col gap-6 text-white p-2">
            <div>
                <label for="sort-by" class="block text-sm font-medium text-accentText mb-2">Sort By</label>
                <select id="sort-by" class="w-full bg-searchBar p-3 rounded-md border border-ratingBox focus:ring-2 focus:ring-darkAccent focus:border-darkAccent transition">
                    <option value="dateAdded_desc" ${state.sortBy === 'dateAdded_desc' ? 'selected' : ''}>Recently Added</option>
                    <option value="releaseDate_desc" ${state.sortBy === 'releaseDate_desc' ? 'selected' : ''}>Release Date</option>
                    <option value="rating_desc" ${state.sortBy === 'rating_desc' ? 'selected' : ''}>Top Rated</option>
                </select>
            </div>
            <div>
                <label for="filter-genre" class="block text-sm font-medium text-accentText mb-2">Filter by Genre</label>
                <select id="filter-genre" class="w-full bg-searchBar p-3 rounded-md border border-ratingBox focus:ring-2 focus:ring-darkAccent focus:border-darkAccent transition">
                    <option value="all">All Genres</option>
                    ${state.uniqueGenres.sort((a, b) => a.name.localeCompare(b.name)).map(g => `<option value="${g.id}" ${state.filterByGenre == g.id ? 'selected' : ''}>${g.name}</option>`).join('')}
                </select>
            </div>
        </div>
    `;
    openDrawer(drawerContentHTML);

    const handleFilterChange = (e) => {
        if (e.target.id === 'sort-by' || e.target.id === 'filter-genre') {
            if (e.target.id === 'sort-by') state.sortBy = e.target.value;
            if (e.target.id === 'filter-genre') state.filterByGenre = e.target.value;
            renderWatchlist();
        }
    };
    
    document.addEventListener('change', handleFilterChange, { signal });
  }, { signal });

  gridContainer.addEventListener('click', (e) => {
    if (e.target.id === 'retry-watchlist-fetch') {
      gridContainer.innerHTML = renderSkeleton();
      setupFirestoreListeners();
    }
  }, { signal });
}

function cleanup() {
  unsubscribeMovies();
  unsubscribeTv();
  if (eventController) {
    eventController.abort();
  }
  console.log("WatchlistScreen cleaned up: All Firestore and DOM listeners removed.");
}

export const WatchlistScreen = {
  render,
  after_render,
  cleanup,
  layout: 'AppShellLayout'
};
