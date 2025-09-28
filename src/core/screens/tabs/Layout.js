

/**
 * @file layouts.js
 * This file acts as a registry for all layout functions in the application.
 * The App.js orchestrator will use this registry to apply the correct
 * layout based on the 'layout' property of a screen component.
 */

/**
 * The main application shell with the bottom tab bar.
 * This is the default layout for most primary screens.
 * @param {string} screenContent - The HTML content of the screen.
 * @returns {string} The full page HTML with the shell.
 */
function AppShellLayout(screenContent) {
  return `
    <div class="flex flex-col h-screen bg-primary text-text">
      <!-- Main content area where screens will be rendered -->
      <main class="flex-grow overflow-y-auto pb-20 min-h-[100%]">
        ${screenContent}
      </main>

      <!-- Standard, Persistent Bottom Tab Bar -->
      <nav class="flex-shrink-0 bg-primary/90 backdrop-blur-sm flex justify-around items-center p-0.5 h-16 fixed bottom-0 w-full left-0 right-0 z-50">
        <a href="#/home" class="tab-link flex flex-col items-center justify-center w-full p-2 rounded-full transition-colors text-text bg-darkAccent/50">
          <ion-icon data-name="home" name="home-outline" class="text-2xl"></ion-icon>
          <span class="text-xs mt-1 sr-only">Home</span>
        </a>
        <a href="#/search" class="tab-link flex flex-col items-center justify-center w-full p-2 rounded-full transition-colors text-text">
          <ion-icon data-name="search" name="search-outline" class="text-2xl"></ion-icon>
          <span class="text-xs mt-1 sr-only">Search</span>
        </a>
        <a href="#/watchlist" class="tab-link flex flex-col items-center justify-center w-full p-2 rounded-full transition-colors text-text">
          <ion-icon data-name="bookmark" name="bookmark-outline" class="text-2xl"></ion-icon>
          <span class="text-xs mt-1 sr-only">Watchlist</span>
        </a>
        <a href="#/profile" class="tab-link flex flex-col items-center justify-center w-full p-2 rounded-full transition-colors text-text">
          <ion-icon data-name="person" name="person-outline" class="text-2xl"></ion-icon>
          <span class="text-xs mt-1 sr-only">Profile</span>
        </a>
      </nav>
    </div>
  `;
}

/**
 * A "layout" that does nothing. It simply returns the content as-is.
 * This is used for screens that need to take over the entire viewport,
 * like a full-screen search or a special presentation view.
 * @param {string} screenContent - The HTML content of the screen.
 * @returns {string} The screen content, unchanged.
 */
function NoLayout(screenContent) {
  return screenContent;
}

/**
 * A layout for detail screens (e.g., movie details).
 * It features a header with a back button instead of the main tab bar.
 * (This is a placeholder for future use).
 * @param {string} screenContent - The HTML for the detail screen.
 * @returns {string} The complete HTML structure for the detail page.
 */
function DetailPageLayout(screenContent) {
    return `
      <div class="flex flex-col h-screen bg-primary text-text">
      <header class="absolute top-0 left-0 w-full h-1/2 z-0">
        <img src="assets/images/bg.png" alt="Abstract background" class="w-full h-full object-cover opacity-30" />
      </header>
      
        <header class="flex-shrink-0 flex items-center px-5 py-2 bg-primary">
          <button onclick="window.history.back()" class="text-white p-2 rounded-full hover:bg-ratingBox transition-colors">
            <ion-icon name="arrow-back-outline" class="text-2xl"></ion-icon>
          </button>
          <h1 class="text-lg font-bold text-white flex-1 text-center pr-12">Details</h1>
        </header>
        <main id="screen-root" class="flex-grow overflow-y-auto">
          ${screenContent}
        </main>
      </div>
    `;
  }

// --- The Layout Registry ---
// We export a single object that maps layout names to their functions.
// This allows App.js to dynamically select the correct layout.
export const Layouts = {
  AppShellLayout,
  NoLayout,
  DetailPageLayout, // Ready for when we build the movie details page
};
