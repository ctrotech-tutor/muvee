/**
 * @file MovieDetailsScreen.js
 * @description [UPDATED] This screen displays movie details, uses the flexible
 * HeaderLayout, and implements a full cleanup lifecycle. It is updated to use
 * the refactored, generic TMDB service functions.
 */

// --- Imports ---
// UPDATED: getMovieCredits is replaced with the generic getCredits function.
import { getMovieDetails, getCredits, getSimilarMovies, getVideos } from '../../lib/tmdb.js';
import { auth } from '../../lib/firebase.js';
import { addToWatchlist, removeFromWatchlist, isInWatchlist } from '../../lib/db.js';
import { GenreTags, ReadMoreOverview } from '../components/DetailScreenComponents.js';
import { openVideoPlayer } from '../components/VideoPlayer.js';
import { getDominantColor } from '../../lib/colorExtractor.js';

// --- [LIFECYCLE] AbortController for Event Listeners ---
let eventController;

// --- UI Component Functions (No changes needed here) ---

function CastSection(cast, movieId) {
  if (!cast || cast.length === 0) return '';
  return `
    <div class="p-4">
      <div class="flex justify-between items-center mb-3">
        <h2 class="text-xl font-bold text-white">Top Billed Cast</h2>
        <a href="#/movie/${movieId}/cast" class="text-accentText text-sm font-semibold hover:underline">
          View All
        </a>
      </div>
      <div class="flex overflow-x-auto gap-4 pb-4 scrollbar-hide">
        ${cast.slice(0, 10).map(member => `
          <a href="#/person/${member.id}" class="flex-shrink-0 w-28 text-center">
            <img src="${member.profile_path}" alt="${member.name}" class="w-full h-40 object-cover rounded-lg shadow-md bg-ratingBox" loading="lazy">
            <p class="font-semibold mt-2 text-sm truncate text-white">${member.name}</p>
            <p class="text-accentText text-xs truncate">${member.character}</p>
          </a>
        `).join('')}
      </div>
    </div>
  `;
}

function SimilarMoviesSection(movies) {
  if (!movies || movies.length === 0) return '';
  return `
    <div class="p-4">
      <h2 class="text-xl font-bold mb-3 text-white">Similar Movies</h2>
      <div class="flex overflow-x-auto gap-4 pb-4 scrollbar-hide">
        ${movies.slice(0, 10).map(movie => `
          <div class="flex-shrink-0 w-32">
            <a href="#/movie/${movie.id}" class="block transform transition-transform hover:scale-105">
              <img src="${movie.posterUrl || 'https://via.placeholder.com/300x450.png?text=No+Poster'}" alt="${movie.title}" class="w-full h-48 object-cover rounded-lg shadow-md bg-ratingBox" loading="lazy">
              <p class="font-semibold mt-2 text-sm truncate text-white">${movie.title}</p>
            </a>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function HorizontalListSkeleton() {
  return `
    <div class="p-4 animate-pulse">
      <div class="h-6 w-48 bg-ratingBox rounded mb-3"></div>
      <div class="flex overflow-x-auto gap-4 pb-4">
        ${Array(5).fill(0).map(() => `
          <div class="flex-shrink-0 w-28">
            <div class="w-full h-40 bg-ratingBox rounded-lg"></div>
            <div class="h-4 bg-ratingBox rounded mt-2"></div>
            <div class="h-3 bg-ratingBox rounded mt-1 w-3/4"></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderSkeleton() {
  return `
    <div class="p-4 animate-pulse">
      <div class="h-48 md:h-64 bg-ratingBox rounded-lg"></div>
      <div class="h-8 bg-ratingBox rounded mt-4 w-3/4"></div>
      <div class="h-4 bg-ratingBox rounded mt-2 w-1/2"></div>
      <div class="flex gap-2 mt-4">
        <div class="h-6 w-20 bg-ratingBox rounded-full"></div>
        <div class="h-6 w-24 bg-ratingBox rounded-full"></div>
      </div>
      <div class="space-y-2 mt-4">
          <div class="h-4 bg-ratingBox rounded"></div>
          <div class="h-4 bg-ratingBox rounded"></div>
          <div class="h-4 bg-ratingBox rounded w-5/6"></div>
      </div>
    </div>
  `;
}

// --- Main Content Rendering (No changes needed here) ---

function renderContent(screenRoot, movie) {
  const overviewId = `movie-overview-${movie.id}`;
  screenRoot.innerHTML = `
    <div id="dynamic-bg-container" class="absolute top-0 left-0 w-full h-96 -z-10 transition-all duration-500"></div>
    <div class="text-white relative pb-10">
      <button id="watchlist-fab" class="fixed z-50 bottom-20 right-5 h-14 w-14 bg-darkAccent rounded-xl flex items-center justify-center shadow-lg transform transition-transform active:scale-95">
        <div id="fab-icon-container"></div>
      </button>
      <div class="relative">
        <img src="${movie.backdropUrl}" alt="${movie.title} backdrop" class="w-full h-48 md:h-64 object-cover">
        <div class="absolute inset-0 bg-gradient-to-t from-primary to-transparent"></div>
        <button id="trailer-btn" class="hidden absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/40 backdrop-blur-sm text-white rounded-full h-16 w-16 flex items-center justify-center transform transition-transform hover:scale-110 active:scale-95">
          <ion-icon name="play" class="text-4xl ml-1"></ion-icon>
        </button>
      </div>
      <div class="p-4 -mt-16 relative z-10">
        <h1 class="text-3xl font-bold">${movie.title}</h1>
        <div class="flex items-center space-x-4 text-sm text-accentText mt-1">
          <span>${movie.releaseDate ? movie.releaseDate.split('-')[0] : 'N/A'}</span>
          <span>•</span>
          <span>${movie.runtime ? `${movie.runtime} min` : 'N/A'}</span>
          <span class="flex items-center"><ion-icon name="star" class="text-yellow-400 mr-1"></ion-icon>${movie.rating}</span>
        </div>
        <div class="mt-4 flex gap-3">
          <a href="#/player/movie/${movie.id}" class="flex-1 bg-darkAccent text-white font-bold flex items-center justify-center gap-2 py-3 rounded-lg hover:scale-105 transition-transform">
            <ion-icon name="play-circle-outline" class="text-2xl"></ion-icon>
            <span>Watch Now</span>
          </a>
        </div>
        ${GenreTags(movie.genres)}
        ${ReadMoreOverview(movie.overview, overviewId)}
      </div>
      <div id="cast-section-container">${HorizontalListSkeleton()}</div>
      <div id="similar-movies-container">${HorizontalListSkeleton()}</div>
    </div>
  `;
}

// --- Initialization Functions (No changes needed here) ---

function initReadMore(overviewId) {
  const readMoreBtn = document.getElementById(`read-more-btn-${overviewId}`);
  if (!readMoreBtn) return;
  readMoreBtn.addEventListener('click', () => {
    const ellipsis = document.getElementById(`overview-ellipsis-${overviewId}`);
    const moreText = document.getElementById(`overview-more-text-${overviewId}`);
    if (ellipsis && moreText) {
      const isCollapsed = ellipsis.style.display !== 'none';
      ellipsis.style.display = isCollapsed ? 'none' : 'inline';
      moreText.classList.toggle('hidden');
      readMoreBtn.textContent = isCollapsed ? 'Show Less' : 'Read More';
    }
  }, { signal: eventController.signal });
}

async function initWatchlistButton(movie) {
  const watchlistFab = document.getElementById('watchlist-fab');
  if (!watchlistFab) return;
  const fabIconContainer = document.getElementById('fab-icon-container');
  const userId = auth.currentUser?.uid;
  if (!userId) {
    watchlistFab.style.display = 'none';
    return;
  }
  const setFabToAdd = () => fabIconContainer.innerHTML = `<ion-icon name="add-outline" class="text-3xl text-white"></ion-icon>`;
  const setFabToSaved = () => fabIconContainer.innerHTML = `<ion-icon name="checkmark-outline" class="text-3xl text-white"></ion-icon>`;
  const setFabToLoading = () => fabIconContainer.innerHTML = `<div class="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>`;
  setFabToLoading();
  const initialInWatchlist = await isInWatchlist(userId, movie.id, 'movie');
  initialInWatchlist ? setFabToSaved() : setFabToAdd();
  watchlistFab.addEventListener('click', async () => {
    watchlistFab.disabled = true;
    setFabToLoading();
    const isCurrentlyInWatchlist = await isInWatchlist(userId, movie.id, 'movie');
    try {
      if (isCurrentlyInWatchlist) {
        await removeFromWatchlist(userId, movie.id, 'movie');
        setFabToAdd();
      } else {
        await addToWatchlist(userId, movie, 'movie');
        setFabToSaved();
      }
    } catch (err) {
      console.error("Failed to update movie watchlist:", err);
      isCurrentlyInWatchlist ? setFabToSaved() : setFabToAdd();
    } finally {
      watchlistFab.disabled = false;
    }
  }, { signal: eventController.signal });
}

async function initTrailerButton(contentId, contentType, backdropUrl) {
  const trailerBtn = document.getElementById('trailer-btn');
  if (!trailerBtn) return;
  try {
    const videos = await getVideos(contentId, contentType);
    const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube');
    if (trailer && trailer.key) {
      trailerBtn.classList.remove('hidden');
      trailerBtn.addEventListener('click', () => {
        openVideoPlayer(trailer.key, backdropUrl);
      }, { signal: eventController.signal });
    }
  } catch (error) {
    console.error("Could not fetch or initialize trailer button:", error);
  }
}

async function initDynamicBackground(posterUrl) {
  const bgContainer = document.getElementById('dynamic-bg-container');
  if (!posterUrl || !bgContainer) return;
  try {
    const dominantColorRgb = await getDominantColor(posterUrl);
    if (dominantColorRgb) {
      bgContainer.style.backgroundImage = `linear-gradient(to bottom, rgba(${dominantColorRgb}, 0.3) 0%, rgba(${dominantColorRgb}, 0.05) 50%, transparent 100%)`;
    }
  } catch (error) {
    console.error("Failed to apply dynamic background:", error);
  }
}

// --- Screen Component Definition ---

function render(params) {
  const movieId = params?.id;
  if (!movieId) {
    return `<div class="p-8 text-center text-red-400">Error: Movie ID is missing.</div>`;
  }
  return `<div id="screen-root">${renderSkeleton()}</div>`;
}

async function after_render(params) {
  const movieId = params?.id;
  if (!movieId) return;

  eventController = new AbortController();
  const screenRoot = document.getElementById('screen-root');
  if (!screenRoot) return;

  try {
    const movie = await getMovieDetails(movieId);

    const headerTitle = document.getElementById('page-header-title');
    if (headerTitle) {
      headerTitle.textContent = movie.title;
    }

    renderContent(screenRoot, movie);

    initReadMore(`movie-overview-${movie.id}`);
    initWatchlistButton(movie);
    initTrailerButton(movie.id, 'movie', movie.backdropUrl);
    initDynamicBackground(movie.posterUrl);

    // ✅ UPDATED: Asynchronously load secondary content using the new generic functions.
    (async () => {
        const [creditsResult, similarMoviesResult] = await Promise.allSettled([
            getCredits(movieId, 'movie'), // Use generic getCredits with content type
            getSimilarMovies(movieId)
        ]);
        const castContainer = document.getElementById('cast-section-container');
        if (creditsResult.status === 'fulfilled' && creditsResult.value.cast?.length > 0) {
            castContainer.innerHTML = CastSection(creditsResult.value.cast, movieId);
        } else {
            castContainer.innerHTML = '';
            if(creditsResult.status === 'rejected') console.error("Failed to load cast:", creditsResult.reason);
        }
        const similarMoviesContainer = document.getElementById('similar-movies-container');
        if (similarMoviesResult.status === 'fulfilled' && similarMoviesResult.value?.length > 0) {
            similarMoviesContainer.innerHTML = SimilarMoviesSection(similarMoviesResult.value);
        } else {
            similarMoviesContainer.innerHTML = '';
            if(similarMoviesResult.status === 'rejected') console.error("Failed to load similar movies:", similarMoviesResult.reason);
        }
    })();

  } catch (error) {
    console.error("Failed to render MovieDetailsScreen:", error);
    screenRoot.innerHTML = `<div class="p-8 text-center text-red-400">Error: Could not load movie details.</div>`;
  }
}

function cleanup() {
  if (eventController) {
    eventController.abort();
    console.log("MovieDetailsScreen cleaned up: All event listeners removed.");
  }
}

export const MovieDetailsScreen = {
  render,
  after_render,
  cleanup,
  layout: 'HeaderLayout'
};
