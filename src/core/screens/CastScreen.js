/**
 * @file CastScreen.js
 * @description [REVERTED] A polished screen that displays the full cast list for a movie.
 * It uses the modern HeaderLayout, features a memory-safe infinite scroll,
 * and dynamically updates the header title.
 */

// --- Imports ---
// UPDATED: We only need getCredits and getMovieDetails now.
import { getCredits, getMovieDetails } from '../../lib/tmdb.js';

// --- [LIFECYCLE] AbortController for Event Listeners & Observers ---
let eventController;

// --- UI Component Functions (No changes needed) ---

function renderLayout() {
  return `
    <div class="p-4">
      <div id="cast-grid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2">
        <!-- Grid is populated by the scroll handler -->
      </div>
      
      <div id="infinite-scroll-loader" class="text-center mt-8 h-12 flex justify-center items-center" style="display: none;">
        <div class="w-8 h-8 border-4 border-ratingBox border-t-darkAccent rounded-full animate-spin"></div>
      </div>
    </div>
  `;
}

function renderCastBatch(castBatch) {
  return castBatch.map(member => `
    <a href="#/person/${member.id}" class="cast-member-item flex items-center space-x-4 p-2 rounded-lg hover:bg-ratingBox transition-colors duration-200">
      <img
        src="${member.profile_path}"
        alt="${member.name}"
        class="w-16 h-24 object-cover rounded-lg bg-ratingBox shadow-md"
        loading="lazy"
      >
      <div>
        <p class="font-bold text-white">${member.name}</p>
        <p class="text-sm text-accentText">${member.character}</p>
      </div>
    </a>
  `).join('');
}

function renderSkeleton() {
  return `
    <div class="p-4 animate-pulse">
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        ${Array(12).fill(0).map(() => `
          <div class="flex items-center space-x-4">
            <div class="w-16 h-24 rounded-lg bg-ratingBox"></div>
            <div class="flex-1 space-y-2">
              <div class="h-4 bg-ratingBox rounded w-3/4"></div>
              <div class="h-4 bg-ratingBox rounded w-1/2"></div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// --- Screen Component Definition ---

function render(params) {
  // ✅ REVERTED: Only check for the movie ID.
  if (!params?.id) {
    return `<div class="p-8 text-center text-red-400">Error: Movie ID is missing.</div>`;
  }
  return `<div id="screen-root">${renderSkeleton()}</div>`;
}

async function after_render(params) {
  // ✅ REVERTED: Only get the movie ID from the params.
  const movieId = params?.id;
  if (!movieId) return;

  // --- LIFECYCLE: Create a new controller for this screen instance ---
  eventController = new AbortController();
  const { signal } = eventController;

  const screenRoot = document.getElementById('screen-root');
  if (!screenRoot) return;

  try {
    // ✅ REVERTED: Fetch movie credits and details concurrently.
    const [credits, details] = await Promise.all([
        getCredits(movieId, 'movie'), // Still use generic getCredits, but hardcode 'movie'
        getMovieDetails(movieId)
    ]);

    const fullCast = credits.cast || [];
    const movieTitle = details.title || 'Movie';

    // --- DYNAMIC TITLE: Update the header title ---
    const headerTitle = document.getElementById('page-header-title');
    if (headerTitle) {
      headerTitle.textContent = `Cast of ${movieTitle}`;
    }

    if (fullCast.length === 0) {
      screenRoot.innerHTML = `<p class="text-accentText text-center p-8">No cast information available for ${movieTitle}.</p>`;
      return;
    }

    // Render the main layout for the cast grid
    screenRoot.innerHTML = renderLayout();
    const grid = document.getElementById('cast-grid');
    const loader = document.getElementById('infinite-scroll-loader');

    // --- State for Infinite Scroll ---
    let visibleCount = 0;
    const BATCH_SIZE = 20;
    let isFetching = false;

    const loadMoreItems = () => {
      if (isFetching || visibleCount >= fullCast.length) return;

      isFetching = true;
      loader.style.display = 'flex';

      setTimeout(() => {
        const nextBatch = fullCast.slice(visibleCount, visibleCount + BATCH_SIZE);
        
        if (nextBatch.length > 0) {
          grid.insertAdjacentHTML('beforeend', renderCastBatch(nextBatch));
          visibleCount += nextBatch.length;
        }
        
        if (visibleCount >= fullCast.length) {
          loader.style.display = 'none';
        }

        isFetching = false;
      }, 100);
    };

    // Initial load
    loadMoreItems();

    // --- LIFECYCLE: Setup the observer ---
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        loadMoreItems();
      }
    }, { rootMargin: '0px 0px 400px 0px' });

    observer.observe(loader);

    // --- LIFECYCLE: Register the observer for cleanup ---
    signal.addEventListener('abort', () => {
      observer.disconnect();
    });

  } catch (error) {
    console.error("Failed to render CastScreen:", error);
    screenRoot.innerHTML = `<div class="p-8 text-center text-red-400">Error: Could not load cast details.</div>`;
  }
}

/**
 * [LIFECYCLE] Cleanup function called by the router before navigating away.
 */
function cleanup() {
  if (eventController) {
    eventController.abort();
    console.log("CastScreen cleaned up: IntersectionObserver disconnected.");
  }
}

// --- Export the Screen ---
export const CastScreen = {
  render,
  after_render,
  cleanup,
  layout: 'HeaderLayout'
};
