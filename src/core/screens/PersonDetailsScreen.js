/**
 * @file PersonDetailsScreen.js
 * @description [FINAL, REFACTORED] A polished screen for displaying person details.
 * It now uses the modern HeaderLayout, is fully memory-safe with a cleanup
 * lifecycle, and dynamically updates the header title.
 */

// --- Imports ---
import { getPersonDetails, getPersonMovieCredits } from '../../lib/tmdb.js';
import { ReadMoreOverview } from '../components/DetailScreenComponents.js';

// --- [LIFECYCLE] AbortController for Event Listeners ---
let eventController;

// --- UI Component Functions ---

function KnownForSection(movies) {
  if (!movies || movies.length === 0) {
    return `
      <div class="mt-8">
        <h2 class="text-xl font-bold text-white mb-4">Known For</h2>
        <p class="text-accentText">No movie credits found for this person.</p>
      </div>
    `;
  }
  return `
    <div class="mt-8">
      <h2 class="text-xl font-bold text-white mb-4">Known For</h2>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4">
        ${movies.slice(0, 12).map(movie => `
          <a href="#/movie/${movie.id}" class="block group text-center">
            <div class="aspect-[2/3] bg-ratingBox rounded-md overflow-hidden">
              <img src="${movie.posterUrl}" alt="${movie.title}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy">
            </div>
            <p class="text-sm font-semibold text-white truncate mt-2 group-hover:underline">${movie.title}</p>
          </a>
        `).join('')}
      </div>
    </div>
  `;
}

function KnownForSkeleton() {
  return `
    <div class="mt-8 animate-pulse">
      <div class="h-7 w-32 bg-ratingBox rounded-md mb-4"></div>
      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 gap-4">
        ${Array(4).fill(0).map(() => `
          <div>
            <div class="aspect-[2/3] w-full bg-ratingBox rounded-md"></div>
            <div class="h-4 bg-ratingBox rounded mt-2"></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderContent(screenRoot, person) {
  const overviewId = `person-bio-${person.id}`;
  screenRoot.innerHTML = `
    <div class="p-4 md:p-6 text-white">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        <div class="md:col-span-1">
          <div class="aspect-[2/3] w-full bg-ratingBox rounded-lg overflow-hidden shadow-lg">
            <img src="${person.profilePath}" alt="${person.name}" class="w-full h-full object-cover">
          </div>
          <div class="mt-4 space-y-2 text-sm">
            ${person.birthday ? `<div class="flex justify-between gap-4"><strong class="text-accentText flex-shrink-0">Born:</strong><span class="text-right">${person.birthday}</span></div>` : ''}
            ${person.placeOfBirth ? `<div class="flex justify-between gap-4"><strong class="text-accentText flex-shrink-0">Place of Birth:</strong><span class="text-right">${person.placeOfBirth}</span></div>` : ''}
            ${person.deathday ? `<div class="flex justify-between gap-4"><strong class="text-accentText flex-shrink-0">Died:</strong><span class="text-right">${person.deathday}</span></div>` : ''}
          </div>
        </div>
        <div class="md:col-span-2">
          <h1 class="text-3xl md:text-4xl font-bold">${person.name}</h1>
          <div class="mt-4">
            <h2 class="text-xl font-bold mb-2">Biography</h2>
            ${ReadMoreOverview(person.biography, overviewId)}
          </div>
          <div id="known-for-container">${KnownForSkeleton()}</div>
        </div>
      </div>
    </div>
  `;
}

function renderSkeleton() {
  return `
    <div class="p-4 md:p-6 animate-pulse">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        <div class="md:col-span-1">
          <div class="w-full aspect-[2/3] bg-ratingBox rounded-lg"></div>
          <div class="mt-4 space-y-3"><div class="h-4 bg-ratingBox rounded w-full"></div><div class="h-4 bg-ratingBox rounded w-3/4"></div></div>
        </div>
        <div class="md:col-span-2">
          <div class="h-10 bg-ratingBox rounded w-3/4"></div>
          <div class="mt-6 space-y-2"><div class="h-4 bg-ratingBox rounded"></div><div class="h-4 bg-ratingBox rounded"></div><div class="h-4 bg-ratingBox rounded w-5/6"></div></div>
          ${KnownForSkeleton()}
        </div>
      </div>
    </div>
  `;
}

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
  }, { signal: eventController.signal }); // Attach the signal for cleanup
}

// --- Screen Component Definition ---

function render(params) {
  if (!params?.id) return `<div class="p-8 text-center text-red-400">Error: Person ID is missing.</div>`;
  return `<div id="screen-root">${renderSkeleton()}</div>`;
}

async function after_render(params) {
  const personId = params?.id;
  if (!personId) return;

  // --- LIFECYCLE: Create a new controller for this screen instance ---
  eventController = new AbortController();

  const screenRoot = document.getElementById('screen-root');
  if (!screenRoot) return;

  try {
    const person = await getPersonDetails(personId);

    // --- DYNAMIC TITLE: Update the header title ---
    const headerTitle = document.getElementById('page-header-title');
    if (headerTitle) {
      headerTitle.textContent = person.name;
    }

    renderContent(screenRoot, person);
    initReadMore(`person-bio-${person.id}`);

    (async () => {
      const knownForContainer = document.getElementById('known-for-container');
      try {
        const movies = await getPersonMovieCredits(personId);
        knownForContainer.innerHTML = KnownForSection(movies);
      } catch (error) {
        console.error("Failed to load person's movie credits:", error);
        knownForContainer.innerHTML = `<div class="mt-8 p-4 border border-dashed border-red-400/50 rounded-md"><p class="text-red-400 text-center">Could not load movie credits.</p></div>`;
      }
    })();

  } catch (error) {
    console.error("Failed to render PersonDetailsScreen:", error);
    screenRoot.innerHTML = `<div class="p-8 text-center text-red-400">Error: Could not load person details.</div>`;
  }
}

/**
 * [LIFECYCLE] Cleanup function called by the router before navigating away.
 */
function cleanup() {
  if (eventController) {
    eventController.abort();
    console.log("PersonDetailsScreen cleaned up: Event listeners removed.");
  }
}

// --- Export the Screen ---
export const PersonDetailsScreen = {
  render,
  after_render,
  cleanup,
  layout: 'HeaderLayout' // Use the modern, flexible layout
};
