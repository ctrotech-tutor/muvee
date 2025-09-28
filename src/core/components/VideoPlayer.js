/**
 * @file VideoPlayer.js
 * A "Gold Standard," fully custom media player component inspired by modern streaming apps.
 * It features a minimal, auto-hiding UI with a central play/pause button, a multi-layered
 * seek bar (with buffered progress) powered by Hammer.js for reliable touch input,
 * and is engineered for maximum performance and a premium user experience.
 */

import { openDrawer, closeDrawer } from './Drawer.js';

// --- Private State ---
let player, timeUpdateInterval, controlsHideTimeout, seekBarHammer;

// --- YouTube API Loader ---
let isApiReady = false;
let apiReadyCallbacks = [];
function loadYouTubeApi() {
  if (document.getElementById('youtube-iframe-api')) return;
  const tag = document.createElement('script');
  tag.id = 'youtube-iframe-api';
  tag.src = "https://www.youtube.com/iframe_api";
  const firstScriptTag = document.getElementsByTagName('script')[0];
  firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
  window.onYouTubeIframeAPIReady = () => {
    isApiReady = true;
    apiReadyCallbacks.forEach(cb => cb());
    apiReadyCallbacks = [];
  };
}
function onApiReady(callback) {
  if (isApiReady) callback();
  else {
    apiReadyCallbacks.push(callback);
    loadYouTubeApi();
  }
}

// --- UI & Player Logic ---

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs < 10 ? '0' : ''}${secs}`;
}

function updateProgressBar() {
  if (!player || typeof player.getCurrentTime !== 'function') return;
  const currentTime = player.getCurrentTime();
  const duration = player.getDuration();
  if (duration <= 0) return;

  const progressPercent = (currentTime / duration) * 100;
  const loadedPercent = player.getVideoLoadedFraction() * 100;

  document.getElementById('seek-played-bar').style.width = `${progressPercent}%`;
  document.getElementById('seek-buffered-bar').style.width = `${loadedPercent}%`;
  document.getElementById('seek-thumb').style.left = `${progressPercent}%`;
  document.getElementById('subtle-progress-bar').style.width = `${progressPercent}%`;
  document.getElementById('current-time').textContent = formatTime(currentTime);
  document.getElementById('remaining-time').textContent = `-${formatTime(duration - currentTime)}`;
}

function onPlayerStateChange(event) {
  const playPauseBtn = document.getElementById('play-pause-btn-center');
  const playIcon = playPauseBtn?.querySelector('ion-icon');
  const loader = playPauseBtn?.querySelector('div');
  if (!playIcon || !loader) return;

  clearInterval(timeUpdateInterval);

  switch (event.data) {
    case YT.PlayerState.PLAYING:
      playIcon.setAttribute('name', 'pause-outline');
      playIcon.style.display = 'block';
      loader.style.display = 'none';
      timeUpdateInterval = setInterval(updateProgressBar, 250);
      hideControlsWithDelay();
      break;
    case YT.PlayerState.PAUSED:
      playIcon.setAttribute('name', 'play-outline');
      playIcon.style.display = 'block';
      loader.style.display = 'none';
      showControls();
      break;
    case YT.PlayerState.BUFFERING:
      playIcon.style.display = 'none';
      loader.style.display = 'block';
      showControls();
      break;
    case YT.PlayerState.ENDED:
      closeDrawer();
      break;
  }
}

function createPlayer(videoKey) {
  player = new YT.Player('video-player-container', {
    height: '100%',
    width: '100%',
    videoId: videoKey,
    playerVars: { 'autoplay': 1, 'controls': 0, 'rel': 0, 'showinfo': 0, 'modestbranding': 1, 'iv_load_policy': 3, 'playsinline': 1 },
    events: {
      'onReady': (event) => {
        document.getElementById('video-loader')?.remove();
        event.target.playVideo();
      },
      'onStateChange': onPlayerStateChange
    }
  });
}

function destroyPlayer() {
  clearInterval(timeUpdateInterval);
  clearTimeout(controlsHideTimeout);
  if (seekBarHammer) seekBarHammer.destroy();
  if (player && typeof player.destroy === 'function') player.destroy();
  player = null;
  seekBarHammer = null;
}

function showControls() {
  document.getElementById('controls-overlay')?.classList.remove('opacity-0');
  document.getElementById('subtle-progress-bar')?.classList.add('opacity-0');
  clearTimeout(controlsHideTimeout);
}

function hideControls() {
  document.getElementById('controls-overlay')?.classList.add('opacity-0');
  document.getElementById('subtle-progress-bar')?.classList.remove('opacity-0');
}

function hideControlsWithDelay() {
  clearTimeout(controlsHideTimeout);
  controlsHideTimeout = setTimeout(hideControls, 3000);
}

// --- Public API ---

export function openVideoPlayer(videoKey) {
  const playerHTML = `
    <div id="custom-player-wrapper" class="relative aspect-video w-full bg-black rounded-lg overflow-hidden">
      <div id="video-player-container" class="w-full h-full"></div>
      <div id="video-loader" class="absolute inset-0 bg-black flex items-center justify-center z-30">
        <div class="w-10 h-10 border-4 border-ratingBox border-t-darkAccent rounded-full animate-spin"></div>
      </div>
      <div id="controls-overlay" class="absolute inset-0 z-40 flex flex-col justify-between p-4 bg-black/40 opacity-0 transition-opacity duration-300">
        <div></div>
        <div class="flex justify-center">
          <button id="play-pause-btn-center" class="text-white p-2 w-16 h-16 flex items-center justify-center">
            <ion-icon name="play-outline" class="text-6xl"></ion-icon>
            <div class="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin" style="display: none;"></div>
          </button>
        </div>
        <div class="flex items-center gap-3 text-white text-xs font-mono">
          <span id="current-time" class="w-10 text-center">0:00</span>
          <div id="seek-bar-container" class="relative w-full h-4 flex items-center cursor-pointer">
            <div class="absolute w-full h-1 bg-white/20 rounded-full"></div>
            <div id="seek-buffered-bar" class="absolute h-1 bg-white/40 rounded-full" style="width: 0%;"></div>
            <div id="seek-played-bar" class="absolute h-1 bg-darkAccent rounded-full" style="width: 0%;"></div>
            <div id="seek-thumb" class="absolute w-3 h-3 bg-white rounded-full transform -translate-x-1/2" style="left: 0%;"></div>
          </div>
          <span id="remaining-time" class="w-12 text-center">-0:00</span>
          <button id="speed-btn" class="text-white p-2 text-sm font-bold w-12 text-center">1x</button>
          <button id="fullscreen-btn" class="text-white p-2"><ion-icon name="scan-outline" class="text-2xl"></ion-icon></button>
        </div>
      </div>
      <div class="absolute bottom-0 left-0 h-0.5 bg-darkAccent" id="subtle-progress-bar" style="width: 0%;"></div>
    </div>
  `;

  openDrawer(playerHTML);

  setTimeout(() => {
    const wrapper = document.getElementById('custom-player-wrapper');
    const overlay = document.getElementById('controls-overlay');
    const playPauseBtn = document.getElementById('play-pause-btn-center');
    const seekBarContainer = document.getElementById('seek-bar-container');
    const speedBtn = document.getElementById('speed-btn');
    const fullscreenBtn = document.getElementById('fullscreen-btn');

    onApiReady(() => createPlayer(videoKey));

    wrapper.addEventListener('click', (e) => {
      if (e.target === wrapper || e.target === overlay) {
        if (overlay.classList.contains('opacity-0')) {
          showControls();
          if (player && player.getPlayerState() === YT.PlayerState.PLAYING) {
            hideControlsWithDelay();
          }
        } else {
          hideControls();
        }
      }
    });

    playPauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!player) return;
      const state = player.getPlayerState();
      if (state === YT.PlayerState.PLAYING) player.pauseVideo();
      else player.playVideo();
    });

    seekBarHammer = new Hammer(seekBarContainer);
    seekBarHammer.on('panstart panmove panend tap', (ev) => {
      ev.preventDefault();
      if (!player || player.getDuration() <= 0) return;
      const rect = seekBarContainer.getBoundingClientRect();
      let percent = (ev.center.x - rect.left) / rect.width;
      percent = Math.max(0, Math.min(1, percent));
      const newTime = player.getDuration() * percent;
      player.seekTo(newTime, true);
      updateProgressBar();
      if (ev.type === 'panstart') {
        clearInterval(timeUpdateInterval);
        clearTimeout(controlsHideTimeout);
      }
      if (ev.type === 'panend' && player.getPlayerState() === YT.PlayerState.PLAYING) {
        timeUpdateInterval = setInterval(updateProgressBar, 250);
        hideControlsWithDelay();
      }
    });

    speedBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!player) return;
      const rates = [1, 1.5, 2, 0.75];
      const nextRate = rates[(rates.indexOf(player.getPlaybackRate()) + 1) % rates.length];
      player.setPlaybackRate(nextRate);
      speedBtn.textContent = `${nextRate}x`;
      hideControlsWithDelay();
    });

    fullscreenBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (wrapper.requestFullscreen) wrapper.requestFullscreen();
      hideControlsWithDelay();
    });

    const originalClose = closeDrawer;
    window.closeDrawer = () => {
      destroyPlayer();
      originalClose();
      window.closeDrawer = originalClose;
    };
  }, 100);
}
