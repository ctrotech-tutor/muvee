/**
 * @file TvDetailsScreen.js
 * @description [UPDATED] A feature-rich TV detail screen, now using the modern
 * HeaderLayout and a full cleanup lifecycle. It is updated to use the refactored,
 * generic TMDB service functions.
 */

// --- Imports ---
// UPDATED: Replaced getTvShowCredits with the generic getCredits function.
import { getTvShowDetails, getCredits, getSimilarTvShows, getTvSeasonDetails, getVideos } from '../../lib/tmdb.js';
import { auth } from '../../lib/firebase.js';
import { addToWatchlist, removeFromWatchlist, isInWatchlist } from '../../lib/db.js';
import { CastCarousel } from '../components/CastCarousel.js';
import { HorizontalCarousel } from '../components/HorizontalCarousel.js';
import { ReadMoreOverview } from '../components/DetailScreenComponents.js';
import { openDrawer } from '../components/Drawer.js';
import { openVideoPlayer } from '../components/VideoPlayer.js';

// --- [LIFECYCLE] AbortController for Event Listeners ---
let eventController;

// --- UI/UX Helper Functions (No changes needed here) ---

function renderSkeleton() {
  return `
    <div class="p-4 animate-pulse">
      <div class="h-48 md:h-64 bg-ratingBox rounded-lg"></div>
      <div class="h-8 bg-ratingBox rounded mt-4 w-3/4"></div>
      <div class="h-4 bg-ratingBox rounded mt-2 w-1/2"></div>
      <div class="space-y-3 mt-6">
        <div class="h-4 bg-ratingBox rounded"></div>
        <div class="h-4 bg-ratingBox rounded"></div>
        <div class="h-4 bg-ratingBox rounded w-5/6"></div>
      </div>
      <div class="mt-8">
        <div class="h-8 bg-ratingBox rounded w-1/3 mb-4"></div>
        <div class="flex space-x-4">
          <div class="w-24 h-36 bg-ratingBox rounded-lg"></div>
          <div class="w-24 h-36 bg-ratingBox rounded-lg"></div>
          <div class="w-24 h-36 bg-ratingBox rounded-lg"></div>
        </div>
      </div>
    </div>
  `;
}

function renderContent(screenRoot, tvShow) {
  const airDate = tvShow.releaseDate ? new Date(tvShow.releaseDate).getFullYear() : 'N/A';
  const lastAirDate = tvShow.lastAirDate ? new Date(tvShow.lastAirDate).getFullYear() : 'Present';
  const yearRange = airDate === lastAirDate ? airDate : `${airDate} - ${lastAirDate}`;
  const overviewId = `tv-overview-${tvShow.id}`;

  screenRoot.innerHTML = `
    <div class="text-white relative pb-24">
      <button id="watchlist-btn" class="fixed z-50 bottom-20 right-5 h-14 w-14 bg-darkAccent rounded-xl flex items-center justify-center shadow-lg transform transition-transform active:scale-95">
        <div id="fab-icon-box" class="flex items-center justify-center"></div>
      </button>
      <div class="relative">
        <img src="${tvShow.backdropUrl}" alt="${tvShow.title} backdrop" class="w-full h-48 md:h-64 object-cover">
        <div class="absolute inset-0 bg-gradient-to-t from-primary to-transparent"></div>
        <button id="trailer-btn" class="hidden absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-black/40 backdrop-blur-sm text-white rounded-full h-16 w-16 flex items-center justify-center transform transition-transform hover:scale-110 active:scale-95">
          <ion-icon name="play" class="text-4xl ml-1"></ion-icon>
        </button>
      </div>

      <div class="p-4 -mt-16 relative z-10">
        <h1 class="text-3xl font-bold">${tvShow.title}</h1>
        <div class="flex items-center flex-wrap gap-x-4 gap-y-1 text-sm text-accentText mt-2">
          <span>${yearRange}</span>
          <span>•</span>
          <span>${tvShow.numberOfSeasons || 0} Seasons</span>
          <span>•</span>
          <span>${tvShow.numberOfEpisodes || 0} Episodes</span>
          <span class="flex items-center">
            <ion-icon name="star" class="text-yellow-400 mr-1"></ion-icon>
            ${tvShow.rating}
          </span>
        </div>
        <div class="mt-2"><span class="bg-ratingBox text-xs font-bold px-2 py-1 rounded-full">${tvShow.status || 'N/A'}</span></div>
        ${ReadMoreOverview(tvShow.overview, overviewId)}
      </div>

      <div id="seasons-browser" class="px-4 mt-4">
        <h2 class="text-xl font-bold text-white mb-3">Seasons</h2>
        <div id="season-tabs" class="flex space-x-2 overflow-x-auto pb-2 scrollbar-hide border-b-2 border-ratingBox">
          ${tvShow.seasons.map(season => `
            <button class="season-tab-btn whitespace-nowrap text-accentText font-semibold px-4 py-2 rounded-t-lg transition-colors" data-season-number="${season.season_number}">
              ${season.name}
            </button>
          `).join('')}
        </div>
        <div id="episode-list-container" class="mt-4"></div>
      </div>

      <div id="cast-container" class="mt-8"></div>
      <div id="similar-container" class="mt-8"></div>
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

async function initTrailerButton(contentId, contentType) {
  const trailerBtn = document.getElementById('trailer-btn');
  if (!trailerBtn) return;
  try {
    const videos = await getVideos(contentId, contentType);
    const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube');
    if (trailer && trailer.key) {
      trailerBtn.classList.remove('hidden');
      trailerBtn.addEventListener('click', () => openVideoPlayer(trailer.key), { signal: eventController.signal });
    }
  } catch (error) {
    console.error(`Could not fetch trailer for ${contentType} ${contentId}:`, error);
  }
}

async function initWatchlistButton(tvShow) {
  const watchlistFab = document.getElementById('watchlist-btn');
  if (!watchlistFab) return;
  const fabIconContainer = document.getElementById('fab-icon-box');
  const userId = auth.currentUser?.uid;
  if (!userId) {
    watchlistFab.style.display = 'none';
    return;
  }
  const setFabToAdd = () => fabIconContainer.innerHTML = `<ion-icon name="add-outline" class="text-3xl text-white"></ion-icon>`;
  const setFabToSaved = () => fabIconContainer.innerHTML = `<ion-icon name="checkmark-outline" class="text-3xl text-white"></ion-icon>`;
  const setFabToLoading = () => fabIconContainer.innerHTML = `<div class="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>`;
  setFabToLoading();
  const initialInWatchlist = await isInWatchlist(userId, tvShow.id, 'tv');
  initialInWatchlist ? setFabToSaved() : setFabToAdd();
  watchlistFab.addEventListener('click', async () => {
    watchlistFab.disabled = true;
    setFabToLoading();
    const isCurrentlyInWatchlist = await isInWatchlist(userId, tvShow.id, 'tv');
    try {
      if (isCurrentlyInWatchlist) {
        await removeFromWatchlist(userId, tvShow.id, 'tv');
        setFabToAdd();
      } else {
        await addToWatchlist(userId, tvShow, 'tv');
        setFabToSaved();
      }
    } catch (err) {
      console.error("Failed to update TV show watchlist:", err);
      isCurrentlyInWatchlist ? setFabToSaved() : setFabToAdd();
    } finally {
      watchlistFab.disabled = false;
    }
  }, { signal: eventController.signal });
}

function initSeasonBrowser(tvId) {
    const seasonTabsContainer = document.getElementById('season-tabs');
    const episodeListContainer = document.getElementById('episode-list-container');
    if (!seasonTabsContainer || !episodeListContainer) return;

    let activeTab = null;

    const loadSeason = async (seasonNumber) => {
      episodeListContainer.innerHTML = `<div class="flex justify-center items-center h-32"><div class="w-8 h-8 border-4 border-ratingBox border-t-darkAccent rounded-full animate-spin"></div></div>`;
      try {
        const episodes = await getTvSeasonDetails(tvId, seasonNumber);
        episodeListContainer.innerHTML = `
          <div class="space-y-3">
            ${episodes.map(ep => `
              <button class="episode-item-btn flex gap-4 text-left w-full p-2 rounded-lg hover:bg-ratingBox/50 transition-colors" data-episode='${JSON.stringify(ep)}'>
                <div class="w-2/5 flex-shrink-0">
                  <img src="${ep.still_path ? `https://image.tmdb.org/t/p/w300${ep.still_path}` : '/assets/images/poster-placeholder.svg'}" class="w-full aspect-video object-cover rounded-lg bg-ratingBox pointer-events-none">
                </div>
                <div class="flex-grow pointer-events-none">
                  <h4 class="font-bold text-white">${ep.episode_number}. ${ep.name}</h4>
                  <p class="text-xs text-accentText mt-1">${ep.air_date}</p>
                  <p class="text-sm text-text mt-2 line-clamp-2">${ep.overview}</p>
                </div>
              </button>
            `).join('')}
          </div>
        `;
      } catch (e) {
        episodeListContainer.innerHTML = `<p class="text-red-400 text-center">Could not load episodes for this season.</p>`;
      }
    };

    const handleSeasonTabClick = (event) => {
      const tab = event.target.closest('.season-tab-btn');
      if (!tab || tab === activeTab) return;
      if (activeTab) {
        activeTab.classList.remove('bg-ratingBox', 'text-white');
        activeTab.classList.add('text-accentText');
      }
      tab.classList.add('bg-ratingBox', 'text-white');
      tab.classList.remove('text-accentText');
      activeTab = tab;
      loadSeason(tab.dataset.seasonNumber);
    };

    const handleEpisodeClick = (event) => {
      const episodeBtn = event.target.closest('.episode-item-btn');
      if (!episodeBtn) return;
      const episode = JSON.parse(episodeBtn.dataset.episode);
      const drawerContentHTML = `
        <div class="flex flex-col gap-4 text-white">
          <img src="${episode.still_path ? `https://image.tmdb.org/t/p/w500${episode.still_path}` : '/assets/images/poster-placeholder.svg'}" class="w-full aspect-video object-cover rounded-lg bg-ratingBox">
          <a href="#/player/tv/${tvId}/${episode.season_number}/${episode.episode_number}" class="w-full bg-darkAccent text-white font-bold flex items-center justify-center gap-2 py-3 rounded-lg hover:scale-105 transition-transform">
            <ion-icon name="play-circle-outline" class="text-2xl"></ion-icon>
            <span>Watch Episode</span>
          </a>
          <div>
            <h3 class="text-xl font-bold">${episode.name}</h3>
            <p class="text-sm text-accentText mt-1">Season ${episode.season_number}, Episode ${episode.episode_number} • ${episode.air_date}</p>
          </div>
          <p class="text-base text-text">${episode.overview || 'No overview available.'}</p>
        </div>
      `;
      openDrawer(drawerContentHTML);
    };

    seasonTabsContainer.addEventListener('click', handleSeasonTabClick, { signal: eventController.signal });
    episodeListContainer.addEventListener('click', handleEpisodeClick, { signal: eventController.signal });

    const firstTab = seasonTabsContainer.querySelector('.season-tab-btn');
    if (firstTab) {
      firstTab.click();
    } else {
       episodeListContainer.innerHTML = `<p class="text-center text-accentText">No season information available.</p>`;
    }
}

// --- Main Screen Definition ---

function render() {
  return `<div id="screen-root">${renderSkeleton()}</div>`;
}

async function after_render(params) {
  const tvId = params?.id;
  if (!tvId) return;

  eventController = new AbortController();
  const screenRoot = document.getElementById('screen-root');
  if (!screenRoot) return;

  try {
    const tvShow = await getTvShowDetails(tvId);

    const headerTitle = document.getElementById('page-header-title');
    if (headerTitle) {
      headerTitle.textContent = tvShow.title;
    }

    renderContent(screenRoot, tvShow);

    initReadMore(`tv-overview-${tvShow.id}`);
    initWatchlistButton(tvShow);
    initTrailerButton(tvShow.id, 'tv');
    initSeasonBrowser(tvId);

    // ✅ UPDATED: Asynchronously load secondary content using the new generic functions.
    (async () => {
      const [credits, similar] = await Promise.allSettled([
        getCredits(tvId, 'tv'), // Use generic getCredits with content type
        getSimilarTvShows(tvId)
      ]);
      if (credits.status === 'fulfilled' && credits.value.cast?.length > 0) {
        document.getElementById('cast-container').innerHTML = CastCarousel(credits.value.cast);
      } else if (credits.status === 'rejected') console.error("Failed to load cast:", credits.reason);
      if (similar.status === 'fulfilled' && similar.value?.length > 0) {
        document.getElementById('similar-container').innerHTML = HorizontalCarousel('Similar Shows', similar.value, 'tv');
      } else if (similar.status === 'rejected') console.error("Failed to load similar shows:", similar.reason);
    })();

  } catch (error) {
    console.error("Failed to render TvDetailsScreen:", error);
    screenRoot.innerHTML = `<div class="p-8 text-center text-red-400">Error: Could not load TV show details.</div>`;
  }
}

function cleanup() {
  if (eventController) {
    eventController.abort();
    console.log("TvDetailsScreen cleaned up: All event listeners removed.");
  }
}

export const TvDetailsScreen = {
  render,
  after_render,
  cleanup,
  layout: 'HeaderLayout'
};
