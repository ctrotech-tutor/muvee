/**
 * @file layouts.js
 * @description [REFACTORED] This file acts as a registry for all layout functions.
 * It now uses reusable components for headers and the tab bar to reduce duplication
 * and improve maintainability. Layouts are more flexible and accept options.
 */

// --- [Private] Reusable UI Components ---

/**
 * A configuration object for the main navigation tabs.
 * This is now the single source of truth for the tab bar.
 */
const TABS_CONFIG = [
  { path: '/home', icon: 'home-outline', activeIcon: 'home' },
  { path: '/tv', icon: 'tv-outline', activeIcon: 'tv' },
  { path: '/search', icon: 'search-outline', activeIcon: 'search' },
  { path: '/watchlist', icon: 'bookmark-outline', activeIcon: 'bookmark' },
  { path: '/profile', icon: 'person-outline', activeIcon: 'person' },
];

/**
 * Generates the HTML for the main application tab bar.
 * It builds the tabs dynamically from the TABS_CONFIG object.
 * @returns {string} The full HTML for the <nav> element.
 */
function _renderTabBar() {
  const tabs = TABS_CONFIG.map(tab => `
    <a href="#${tab.path}" data-path="${tab.path}" data-icon="${tab.icon}" data-icon-active="${tab.activeIcon}" class="tab-link flex flex-col items-center justify-center w-full p-2 rounded-full transition-all duration-300 ease-in-out text-text">
      <ion-icon name="${tab.icon}" class="text-2xl"></ion-icon>
    </a>
  `).join('');

  return `
    <nav id="main-tabs" class="flex-shrink-0 bg-primary/90 backdrop-blur-sm flex justify-around items-center p-2 h-16 fixed bottom-0 w-full left-0 right-0 z-50 gap-2">
      ${tabs}
    </nav>
  `;
}

/**
 * Creates a standard header with a back button and a dynamic title.
 * @param {object} [options={}] - Configuration for the header.
 * @param {string} [options.title=''] - The title to display.
 * @param {boolean} [options.showBorder=false] - Whether to show a bottom border.
 * @returns {string} The HTML for the <header> element.
 */
function _createHeader(options = {}) {
  const { title = '', showBorder = false } = options;
  const borderClass = showBorder ? 'border-b border-ratingBox' : '';

  return `
    <header class="flex-shrink-0 flex items-center px-4 py-3 bg-primary/80 backdrop-blur-sm sticky top-0 z-40 ${borderClass}">
      <a href="#" onclick="event.preventDefault(); window.history.back();" class="text-white p-2 w-10 h-10 flex items-center justify-center rounded-full hover:bg-ratingBox transition-colors" aria-label="Go back">
        <ion-icon name="arrow-back-outline" class="text-2xl"></ion-icon>
      </a>
      <h1 id="page-header-title" class="text-lg font-bold text-white flex-1 text-center pr-10">${title}</h1>
    </header>
  `;
}


// --- [Public] Layout Functions ---

/**
 * The main application shell with the persistent bottom tab bar.
 * @param {string} screenContent - The HTML content of the screen.
 * @returns {string} The full page HTML including the main shell and tab bar.
 */
function AppShellLayout(screenContent) {
  return `
    <div class="flex flex-col h-screen bg-primary text-text">
      <main class="flex-grow overflow-y-auto pb-20 min-h-full shell">
        ${screenContent}
      </main>
      ${_renderTabBar()}
    </div>
  `;
}

/**
 * A generic layout for screens that need a header with a back button.
 * Replaces DetailPageLayout and GridPageLayout.
 * @param {string} screenContent - The HTML content of the screen.
 * @param {object} [options={}] - Options passed to the header component.
 * @returns {string} The full page HTML with the header.
 */
function HeaderLayout(screenContent, options = {}) {
  return `
    <div class="flex flex-col h-screen bg-primary text-text">
      ${_createHeader(options)}
      <main class="flex-grow overflow-y-auto">
        ${screenContent}
      </main>
    </div>
  `;
}

/**
 * A "layout" that does nothing. Useful for full-screen components.
 * @param {string} screenContent - The HTML content of the screen.
 * @returns {string} The screen content, unchanged.
 */
function NoLayout(screenContent) {
  return screenContent;
}

// Export the registry for the router.
export const Layouts = {
  AppShellLayout,
  HeaderLayout,
  NoLayout,
};
