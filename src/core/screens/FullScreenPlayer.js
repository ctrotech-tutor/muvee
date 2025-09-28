/**
 * @file FullScreenPlayer.js
 * @description A premium, distraction-free, full-screen player using an alternative embed source to minimize ads.
 * This version uses moviesapi.club with the corrected URL structure.
 */

// --- Constants for Easy Tuning ---
const BASE_EMBED_URL = 'https://moviesapi.club'; // Using moviesapi.club
const LOAD_TIMEOUT = 20000; // 20 seconds

// --- UI & State Components ---

function renderErrorState() {
  return `
    <div class="w-full h-full flex flex-col items-center justify-center text-center text-accentText p-4">
      <ion-icon name="alert-circle-outline" class="text-6xl text-red-400/80 mb-4"></ion-icon>
      <h2 class="text-xl font-bold text-white">Playback Error</h2>
      <p class="mt-2 max-w-xs">Could not load the video. The content may be unavailable or the link may be broken.</p>
    </div>
  `;
}

// --- Screen Definition ---

function render() {
  return `
    <div id="fullscreen-player-container" class="w-full h-screen bg-black relative">
      
      <button id="player-back-btn" class="absolute top-5 left-5 z-50 text-white bg-black/50 rounded-full p-2 w-11 h-11 flex items-center justify-center hover:bg-black/80 transition-colors" aria-label="Go back">
        <ion-icon name="chevron-back-outline" class="text-3xl"></ion-icon>
      </button>
      
      <div id="player-loader" class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
        <div class="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
      </div>

      <iframe
        id="player-iframe"
        title="Video player"
        class="w-full h-full border-0 opacity-0 transition-opacity duration-300"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowfullscreen
      ></iframe>
    </div>
  `;
}

async function after_render(params) {
  const { type, id, season, episode } = params;
  const playerContainer = document.getElementById('fullscreen-player-container');
  const playerIframe = document.getElementById('player-iframe');
  const playerLoader = document.getElementById('player-loader');
  const backBtn = document.getElementById('player-back-btn');

  if (!playerContainer || !playerIframe || !playerLoader || !backBtn) return;

  const eventController = new AbortController();
  backBtn.addEventListener('click', () => window.history.back(), { signal: eventController.signal });

  // --- CORRECTED: URL structure for moviesapi.club ---
  let iframeSrc = '';
  if (type === 'movie' && id) {
    iframeSrc = `${BASE_EMBED_URL}/movie/${id}`;
  } else if (type === 'tv' && id && season && episode) {
    iframeSrc = `${BASE_EMBED_URL}/tv/${id}-${season}-${episode}`;
  }

  if (!iframeSrc) {
    playerContainer.innerHTML = renderErrorState();
    playerContainer.insertAdjacentHTML('afterbegin', backBtn.outerHTML);
    document.getElementById('player-back-btn').addEventListener('click', () => window.history.back());
    return;
  }

  // --- SMART LOADER LOGIC ---
  let hasLoaded = false;

  const showPlayer = () => {
    if (hasLoaded) return;
    hasLoaded = true;
    playerLoader.classList.add('hidden');
    playerIframe.style.opacity = '1';
  };

  playerIframe.addEventListener('load', showPlayer);
  playerIframe.src = iframeSrc;

  const fallbackTimeout = setTimeout(showPlayer, LOAD_TIMEOUT);

  eventController.signal.addEventListener('abort', () => {
    clearTimeout(fallbackTimeout);
    playerIframe.removeEventListener('load', showPlayer);
  });
}

function cleanup() {
  console.log("FullScreenPlayer cleaned up.");
}

export const FullScreenPlayer = {
  render,
  after_render,
  cleanup,
  layout: 'NoLayout'
};
