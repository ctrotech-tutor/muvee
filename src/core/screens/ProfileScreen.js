/**
 * @file ProfileScreen.js
 * @description [FINAL, CORRECTED] A modern, interactive, and memory-safe user profile hub.
 * This version now correctly uses the 'ContentCard' component for the "Recently Added" carousel.
 */

// --- Imports ---
import { auth, db, doc, getDoc, updateDoc, signOut, collection, onSnapshot } from '../../lib/firebase.js';
import { getWatchlist } from '../../lib/db.js';
import { findDominantGenreAndType } from '../../lib/algorithm.js';
// ==================================================================
// === BUG FIX: Import the correct ContentCard component ===
// ==================================================================
import { ContentCard } from '../components/ContentCard.js';
// ==================================================================

// --- [LIFECYCLE] Controller and Unsubscribers ---
let eventController;
let unsubscribeMovies = () => {};
let unsubscribeTv = () => {};

// --- UI & State Components ---
function renderSkeleton() {
  return `
    <div class="animate-pulse w-full pt-16">
      <div class="mx-auto w-24 h-24 bg-ratingBox rounded-full"></div>
      <div class="h-8 bg-ratingBox rounded-md w-1/2 mx-auto mt-4"></div>
      <div class="h-4 bg-ratingBox rounded-md w-1/3 mx-auto mt-2"></div>
      <div class="flex justify-around mt-8 gap-4"><div class="h-20 bg-ratingBox rounded-lg w-1/2"></div><div class="h-20 bg-ratingBox rounded-lg w-1/2"></div></div>
      <div class="mt-10"><div class="h-6 w-48 bg-ratingBox rounded mb-4"></div><div class="flex space-x-4"><div class="w-32 h-48 bg-ratingBox rounded-lg flex-shrink-0"></div><div class="w-32 h-48 bg-ratingBox rounded-lg flex-shrink-0"></div><div class="w-32 h-48 bg-ratingBox rounded-lg flex-shrink-0"></div></div></div>
    </div>
  `;
}

// --- Screen Definition ---
function render() {
  return `
    <div id="screen-root" class="flex flex-col min-h-full bg-primary">
      <div class="absolute top-0 left-0 w-full h-1/2 z-0"><img src="assets/images/bg.png" alt="Abstract background" class="w-full h-full object-cover opacity-20" /></div>
      <main id="profile-content-container" class="relative z-10 px-4 pb-10">
        <header class="sticky top-0 -mx-4 px-4 py-2 mb-4 z-20 bg-primary/80 backdrop-blur-sm flex justify-between items-center border-b border-ratingBox/50">
          <h1 id="username-header" class="text-xl font-bold text-white">Loading...</h1>
          <button id="logout-btn" class="text-white p-2 rounded-full hover:bg-ratingBox transition-colors" title="Log Out"><ion-icon name="log-out-outline" class="text-2xl"></ion-icon></button>
        </header>
        <div class="text-center pt-4">
          <div class="relative w-24 h-24 mx-auto group">
            <img id="profile-pic" src="assets/images/person-placeholder.svg" alt="Profile Picture" class="w-full h-full rounded-full object-cover border-2 border-darkAccent bg-ratingBox">
            <div id="profile-pic-overlay" class="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
              <div id="profile-pic-loader" class="hidden w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
            </div>
            <button id="edit-pic-btn" class="absolute bottom-0 right-0 h-8 w-8 bg-darkAccent rounded-full flex items-center justify-center border-2 border-primary hover:scale-110 transition-transform" title="Edit Picture"><ion-icon name="pencil-outline" class="text-white"></ion-icon></button>
          </div>
          <p id="user-email" class="text-sm text-accentText mt-4">...</p>
        </div>
        <div class="flex justify-around text-center mt-8 gap-4">
          <a href="#/watchlist" class="stat-card w-1/2 bg-ratingBox/50 p-4 rounded-xl hover:bg-ratingBox transition-colors">
            <p id="items-saved-count" class="text-3xl font-bold text-white">...</p>
            <p class="text-xs text-text mt-1">Items Saved</p>
          </a>
          <a id="fav-genre-link" href="#" class="stat-card w-1/2 bg-ratingBox/50 p-4 rounded-xl hover:bg-ratingBox transition-colors">
            <p id="fav-genre-stat" class="text-xl font-bold text-white truncate">...</p>
            <p class="text-xs text-text mt-1">Favorite Genre</p>
          </a>
        </div>
        <div id="recently-added-container" class="mt-10">
          <h2 class="text-xl font-bold text-white mb-4">Recently Added</h2>
          <div id="recently-added-carousel" class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide">
            ${Array(3).fill('<div class="w-32 h-48 bg-ratingBox rounded-lg animate-pulse flex-shrink-0"></div>').join('')}
          </div>
        </div>
      </main>
      <input type="file" id="image-upload-input" class="hidden" accept="image/png, image/jpeg, image/webp">
    </div>
  `;
}

async function after_render() {
  eventController = new AbortController();
  const { signal } = eventController;
  const contentContainer = document.getElementById('profile-content-container');
  if (!contentContainer) return;
  const user = auth.currentUser;
  if (!user) {
    contentContainer.innerHTML = `<p class="text-center mt-20 text-accentText">Please log in to see your profile.</p>`;
    return;
  }
  initProfileHeader(user, signal);
  initWatchlistStats(user);
  initRecentItems(user);
  initFavoriteGenre(user);
}

// --- Modular Initialization Functions ---

async function initProfileHeader(user, signal) {
  const userDocRef = doc(db, 'users', user.uid);
  const userDocSnap = await getDoc(userDocRef);
  const userData = userDocSnap.exists() ? userDocSnap.data() : {};
  document.getElementById('username-header').textContent = userData.username || 'User';
  document.getElementById('profile-pic').src = userData.profileImageUrl || 'assets/images/person-placeholder.svg';
  document.getElementById('user-email').textContent = user.email;
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await signOut(auth);
    window.location.hash = '#/home';
    window.location.reload();
  }, { signal });
  const imageUploadInput = document.getElementById('image-upload-input');
  const profilePicLoader = document.getElementById('profile-pic-loader');
  const profilePicImg = document.getElementById('profile-pic');
  const handleUploadClick = () => imageUploadInput.click();
  document.getElementById('edit-pic-btn').addEventListener('click', handleUploadClick, { signal });
  document.getElementById('profile-pic-overlay').addEventListener('click', handleUploadClick, { signal });
  imageUploadInput.addEventListener('change', async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    profilePicLoader.classList.remove('hidden');
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      try {
        await updateDoc(userDocRef, { profileImageUrl: reader.result });
        profilePicImg.src = reader.result;
      } catch (error) {
        console.error("Failed to save new profile image:", error);
      } finally {
        profilePicLoader.classList.add('hidden');
      }
    };
    reader.onerror = () => {
      console.error("Failed to read file for Base64 conversion.");
      profilePicLoader.classList.add('hidden');
    };
  }, { signal });
}

function initWatchlistStats(user) {
  const itemsSavedCountEl = document.getElementById('items-saved-count');
  if (!itemsSavedCountEl) return;
  let movieCount = 0, tvCount = 0;
  const updateCount = () => { itemsSavedCountEl.textContent = movieCount + tvCount; };
  unsubscribeMovies = onSnapshot(collection(db, 'users', user.uid, 'movie_watchlist'), s => { movieCount = s.size; updateCount(); });
  unsubscribeTv = onSnapshot(collection(db, 'users', user.uid, 'tv_watchlist'), s => { tvCount = s.size; updateCount(); });
}

async function initRecentItems(user) {
  const recentlyAddedCarousel = document.getElementById('recently-added-carousel');
  if (!recentlyAddedCarousel) return;
  try {
    const [movies, tvs] = await Promise.all([getWatchlist(user.uid, 'movie'), getWatchlist(user.uid, 'tv')]);
    const combinedWatchlist = [...movies, ...tvs];
    const recentItems = combinedWatchlist.sort((a, b) => b.dateAdded.toMillis() - a.dateAdded.toMillis()).slice(0, 10);
    if (recentItems.length > 0) {
      // ==================================================================
      // === BUG FIX: Use the correct ContentCard function name ===
      // ==================================================================
      recentlyAddedCarousel.innerHTML = recentItems.map(item => ContentCard(item, item.type)).join('');
      // ==================================================================
    } else {
      recentlyAddedCarousel.innerHTML = `<p class="text-accentText text-sm pl-2">No items added yet.</p>`;
    }
  } catch (error) {
    console.error("Failed to load recent items:", error);
    recentlyAddedCarousel.innerHTML = `<p class="text-red-400 text-sm pl-2">Could not load recent items.</p>`;
  }
}

async function initFavoriteGenre(user) {
  const favGenreStatEl = document.getElementById('fav-genre-stat');
  const favGenreLink = document.getElementById('fav-genre-link');
  if (!favGenreStatEl || !favGenreLink) return;
  try {
    const dominantGenre = await findDominantGenreAndType(user.uid);
    if (dominantGenre) {
      favGenreStatEl.textContent = dominantGenre.name;
      favGenreLink.href = `#/genre/${dominantGenre.id}`;
    } else {
      favGenreStatEl.textContent = 'N/A';
    }
  } catch (error) {
    console.error("Failed to calculate favorite genre:", error);
    favGenreStatEl.textContent = 'Error';
  }
}

function cleanup() {
  unsubscribeMovies();
  unsubscribeTv();
  if (eventController) {
    eventController.abort();
  }
  console.log("ProfileScreen cleaned up: All Firestore and DOM listeners removed.");
}

export const ProfileScreen = {
  render,
  after_render,
  cleanup,
  layout: 'AppShellLayout'
};
