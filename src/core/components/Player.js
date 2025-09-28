/**
 * @file Player.js
 * A custom HTML5-based media player component for direct .mp4/.m3u8 streams.
 * Inspired by modern streaming apps, with auto-hiding controls, adaptive streaming (via hls.js),
 * and premium UX.
 */

import { openDrawer, closeDrawer } from './Drawer.js';

// --- Private State ---
let video, controlsHideTimeout, seekBarHammer;

// --- Helpers ---
function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs < 10 ? '0' : ''}${secs}`;
}

function updateProgressBar() {
  if (!video || !video.duration) return;
  const currentTime = video.currentTime;
  const duration = video.duration;

  const progressPercent = (currentTime / duration) * 100;
  const buffered = video.buffered.length ? video.buffered.end(video.buffered.length - 1) : 0;
  const loadedPercent = (buffered / duration) * 100;

  document.getElementById('seek-played-bar').style.width = `${progressPercent}%`;
  document.getElementById('seek-buffered-bar').style.width = `${loadedPercent}%`;
  document.getElementById('seek-thumb').style.left = `${progressPercent}%`;
  document.getElementById('subtle-progress-bar').style.width = `${progressPercent}%`;
  document.getElementById('current-time').textContent = formatTime(currentTime);
  document.getElementById('remaining-time').textContent = `-${formatTime(duration - currentTime)}`;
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

function destroyPlayer() {
  clearTimeout(controlsHideTimeout);
  if (seekBarHammer) seekBarHammer.destroy();
  if (video) {
    video.pause();
    video.src = "";
    video.load();
    video = null;
  }
  seekBarHammer = null;
}

// --- Public API ---
export function openVideoPlayer(streamUrl, posterUrl) {
  const playerHTML = `
    <div id="custom-player-wrapper" class="relative aspect-video w-full bg-black rounded-lg overflow-hidden">
      <video id="video-player" class="w-full h-full" autoplay playsinline poster="${posterUrl || ''}"></video>
      <div id="controls-overlay" class="absolute inset-0 z-40 flex flex-col justify-between p-4 bg-black/40 opacity-0 transition-opacity duration-300">
        <div></div>
        <div class="flex justify-center">
          <button id="play-pause-btn-center" class="text-white p-2 w-16 h-16 flex items-center justify-center">
            <ion-icon name="play-outline" class="text-6xl"></ion-icon>
            <div class="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin hidden"></div>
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
    const playIcon = playPauseBtn.querySelector('ion-icon');
    const loader = playPauseBtn.querySelector('div');

    video = document.getElementById('video-player');

    // HLS support
    if (streamUrl.endsWith('.m3u8') && Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
    } else {
      video.src = streamUrl;
    }

    // Events
    video.addEventListener('playing', () => {
      playIcon.setAttribute('name', 'pause-outline');
      loader.classList.add('hidden');
      hideControlsWithDelay();
    });
    video.addEventListener('pause', () => {
      playIcon.setAttribute('name', 'play-outline');
      loader.classList.add('hidden');
      showControls();
    });
    video.addEventListener('waiting', () => {
      playIcon.style.display = 'none';
      loader.classList.remove('hidden');
      showControls();
    });
    video.addEventListener('ended', () => closeDrawer());
    video.addEventListener('timeupdate', updateProgressBar);

    wrapper.addEventListener('click', (e) => {
      if (e.target === wrapper || e.target === overlay) {
        if (overlay.classList.contains('opacity-0')) {
          showControls();
          if (!video.paused) hideControlsWithDelay();
        } else {
          hideControls();
        }
      }
    });

    playPauseBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (video.paused) video.play();
      else video.pause();
    });

    seekBarHammer = new Hammer(seekBarContainer);
    seekBarHammer.on('pan tap', (ev) => {
      ev.preventDefault();
      if (!video.duration) return;
      const rect = seekBarContainer.getBoundingClientRect();
      let percent = (ev.center.x - rect.left) / rect.width;
      percent = Math.max(0, Math.min(1, percent));
      video.currentTime = video.duration * percent;
      updateProgressBar();
    });

    speedBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const rates = [1, 1.5, 2, 0.75];
      const nextRate = rates[(rates.indexOf(video.playbackRate) + 1) % rates.length];
      video.playbackRate = nextRate;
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