/**
 * @file router.js
 * This file initializes and configures the Navigo router. It acts as the
 * central orchestrator for the application, handling the entire screen
 * rendering lifecycle, including layouts and global hooks.
 */

import { Layouts } from './layouts.js';

// Navigo is loaded via a <script> tag in muvee.html, so it's available on the window object.
const Navigo = window.Navigo;

// 1. Initialize the router with a hash-based strategy.
const router = new Navigo('/', { strategy: 'hash', hash: true });

// 2. Get a reference to the main application container.
const appRoot = document.getElementById('app-root');
if (!appRoot) {
  console.error("CRITICAL: #app-root element not found in the DOM!");
}

// --- Private Rendering Engine ---

/**
 * The private "Smart" Renderer that understands layouts and manages the screen lifecycle.
 * @param {object} screen - The screen component object to render.
 * @param {object} [params] - Optional parameters from the router (e.g., for /movie/:id).
 */
function _renderScreen(screen, params) {
  if (!appRoot) return;

  (async () => {
    try {
      // 1. Await the screen's HTML content
      const content = await screen.render(params);

      // 2. Pick layout
      const layoutName = screen.layout || 'AppShellLayout';
      const layoutFunction = Layouts[layoutName];

      if (!layoutFunction) {
        console.error(`Layout "${layoutName}" not found in layouts.js!`);
        appRoot.innerHTML = `<div class="text-center p-8 text-red-400">Error: Layout not found.</div>`;
        return;
      }

      // 3. Render inside layout
      appRoot.innerHTML = layoutFunction(content);

      // 4. Run after_render (can also be async)
      if (screen.after_render) {
        await screen.after_render(params);
      }
    } catch (err) {
      console.error("Screen rendering failed:", err);
      appRoot.innerHTML = `<div class="text-center p-8 text-red-400">Error loading screen.</div>`;
    }
  })();
}

// --- Global Router Configuration ---

// 1. Define a "Not Found" handler.
router.notFound(() => {
  console.warn("Router: No route matched. Displaying 404 Not Found page.");
  // We can even use our layout system for the 404 page.
  const content = `
    <div class="text-center p-8">
      <h1 class="text-2xl font-bold text-white">404 - Not Found</h1>
      <p class="text-accentText mt-2">The page you are looking for does not exist.</p>
      <a href="#/home" class="text-darkAccent mt-4 inline-block">Go to Home</a>
    </div>
  `;
  // Render it inside the AppShell for consistency.
  appRoot.innerHTML = Layouts.AppShellLayout(content);
  // Manually update the tabs since the normal hooks might not run as expected.
  _updateActiveTab();
});

// 2. Define Global Hooks
router.hooks({
  before: (done) => {
    // This runs before every route change.
    // It's a perfect place to show a global loading indicator.
    appRoot.innerHTML = `<div class="flex justify-center items-center h-screen"><p class="text-accentText">Loading...</p></div>`;
    done(); // This tells Navigo to proceed with the route matching.
  },
  after: () => {
    // This runs after every route change has been resolved and rendered.
    // It's the perfect place for cleanup actions like updating the active tab.
    _updateActiveTab();
  }
});

// --- Private Helper for Tab Styling ---
function _updateActiveTab() {
  const tabLinks = document.querySelectorAll('.tab-link');
  if (tabLinks.length === 0) return;

  const currentPath = window.location.hash || '#/home';
  tabLinks.forEach(link => {
    const linkPath = link.getAttribute('href');
    const icon = link.querySelector('ion-icon');
    const baseName = icon.dataset.name;

    if (linkPath === currentPath) {
      link.classList.add('text-darkAccent');
      link.classList.remove('text-text');
      icon.setAttribute('name', baseName);
    } else {
      link.classList.remove('text-darkAccent');
      link.classList.add('text-text');
      icon.setAttribute('name', `${baseName}-outline`);
    }
  });
}

console.log("🚦 Navigo router initialized and ready.");

// --- Export the configured router instance and the renderer ---
// App.js will import 'router' to define routes and '_renderScreen' to handle the rendering.
export { router, _renderScreen as renderScreen };
