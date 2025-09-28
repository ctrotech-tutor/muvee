/**
 * @file HomeScreen.js
 * The main screen of the application. This is the final, corrected version that
 * prevents race conditions by delaying DOM manipulation in after_render,
 * ensuring the skeleton UI is always visible before data is fetched.
 */

import { router } from '../router.js';
import { auth } from '../../lib/firebase.js';
import { getTrendingMovies, getPopularMovies, getTopRatedMovies } from '../../lib/tmdb.js';
import { getRecommendationsForUser } from '../../lib/algorithm.js';
import { MovieCard } from '../components/MovieCard.js';

// --- UI Helper Functions ---

function createMovieSection(title, movies, sectionId = '') {
  if (!movies || movies.length === 0) return '';
  return `
    <section class="mb-8" id="${sectionId}">
      <h2 class="text-xl font-bold text-white mb-4">${title}</h2>
      <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide">
        ${movies.map(MovieCard).join('')}
      </div>
    </section>
  `;
}

function createSkeletonSection(title) {
  const skeletonCard = `
    <div class="flex-shrink-0 w-32 md:w-40">
      <div class="aspect-[2/3] bg-ratingBox rounded-lg animate-pulse"></div>
      <div class="h-4 bg-ratingBox rounded mt-2 w-3/4 animate-pulse"></div>
    </div>
  `;
  return `
    <section class="mb-8">
      <h2 class="text-xl font-bold text-white mb-4">${title}</h2>
      <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide">
        ${Array(5).fill(skeletonCard).join('')}
      </div>
    </section>
  `;
}

// --- Main Screen Logic ---

/**
 * The render function is SYNCHRONOUS.
 * It immediately returns the full skeleton UI as an HTML string.
 */
function render() {
  console.log("🎨 HomeScreen: render() called. Returning skeleton UI.");
  const skeletonUI = `
    <div class="flex-1 px-5 scrollbar-hide pb-10 min-h-full w-full">
      <header class="absolute top-0 left-0 w-full h-1/2 z-0">
        <img src="assets/images/bg.png" alt="Abstract background" class="w-full h-full object-cover opacity-30" />
      </header>
      <div class="relative z-10">
        <img class="mx-auto mb-5 mt-20 w-16" src="public/logo.svg" />
        <div class="mt-5 flex-1">
          <div onclick="router.navigate('/search')" class="flex items-center bg-searchBar rounded-full px-5 py-3 cursor-pointer transition-colors hover:bg-ratingBox">
            <ion-icon name="search" class="text-darkAccent text-xl"></ion-icon>
            <span class="ml-3 text-text font-medium text-sm">Search for a Movie...</span>
          </div>
        </div>
        <div id="home-screen-content" class="mt-10">
          ${createSkeletonSection('Recommended For You')}
          ${createSkeletonSection('Trending This Week')}
          ${createSkeletonSection('Popular')}
        </div>
      </div>
    </div>
  `;
  return skeletonUI;
}

/**
 * The after_render function is ASYNCHRONOUS.
 * It runs after the skeleton UI is in the DOM. It's responsible for
 * fetching data and attaching event listeners.
 */
async function after_render() {
  console.log("🚀 HomeScreen: after_render() called.");

  // THE FIX: Wrap the core logic in a setTimeout of 0.
  // This pushes the execution to the next event loop cycle, ensuring the DOM
  // from the render() function has been fully painted and is queryable.
  setTimeout(async () => {
    console.log("✅ HomeScreen: DOM is ready. Attaching listeners and fetching data.");

    // --- Attach Event Listeners ---
    const screen = document.getElementById('screen-root');
    if (screen) {
      screen.addEventListener('click', (event) => {
        const movieCard = event.target.closest('.movie-card');
        if (movieCard) {
          const movieId = movieCard.dataset.movieId;
          if (movieId) {
            router.navigate(`/movie/${movieId}`);
          }
        }
      });
    }

    // --- Fetch Data and Populate UI ---
    const contentContainer = document.getElementById('home-screen-content');
    if (!contentContainer) {
      console.error("HomeScreen: CRITICAL - Could not find content container even after delay.");
      return;
    }

    const userId = auth.currentUser?.uid;

    const [
      recsResult,
      trendingResult,
      popularResult,
      topRatedResult
    ] = await Promise.allSettled([
      userId ? getRecommendationsForUser(userId) : Promise.resolve(null),
      getTrendingMovies(),
      getPopularMovies(),
      getTopRatedMovies()
    ]);

    let finalHTML = '';
    if (recsResult.status === 'fulfilled' && recsResult.value) {
      finalHTML += createMovieSection('Recommended For You', recsResult.value);
    }
    if (trendingResult.status === 'fulfilled') {
      finalHTML += createMovieSection('Trending This Week', trendingResult.value);
    }
    if (popularResult.status === 'fulfilled') {
      finalHTML += createMovieSection('Popular', popularResult.value, 'popular-movies-section');
    }
    if (topRatedResult.status === 'fulfilled') {
      finalHTML += createMovieSection('Top Rated', topRatedResult.value);
    }

    contentContainer.innerHTML = finalHTML;
  }, 0); // The '0' is the key to preventing the race condition.
}

export const HomeScreen = {
  render: render,
  after_render: after_render,
  layout: 'AppShellLayout'
};


