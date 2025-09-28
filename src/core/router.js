/**
 * @file router.js
 * @description [FINAL, PRODUCTION-GRADE] This file configures the Navigo router. It features:
 *  1. A universal `routeHandler` with a full component lifecycle (cleanup) to prevent memory leaks.
 *  2. A smart `notFound` handler that uses the standard routeHandler to display a dedicated 404 screen.
 *  3. An `AbortController` to prevent race conditions from rapid navigation.
 *  4. Efficient DOM handling by caching frequently accessed elements.
 */

import { Layouts } from './layouts.js';

// Navigo is loaded via a <script> tag, making it available on the window object.
const Navigo = window.Navigo;

// 1. Initialize the router.
const router = new Navigo('/', { strategy: 'hash', hash: true });

// 2. Get a reference to the main application container.
const appRoot = document.getElementById('app-root');
if (!appRoot) {
  console.error("CRITICAL ERROR: The #app-root element was not found in the DOM. The application cannot start.");
}

// --- State Management for Component Lifecycle & UI ---
let currentNavigationController = new AbortController();
let currentScreenCleanup = null; // Holds the cleanup function of the active screen.
let cachedTabLinks = null; // Cache for tab link elements.

// --- UI Feedback: A smooth, non-blocking loading bar ---

function showLoadingBar() {
  if (document.getElementById('loading-bar')) return;
  const loadingBar = document.createElement('div');
  loadingBar.id = 'loading-bar';
  loadingBar.innerHTML = `<div class="h-full bg-darkAccent"></div>`;
  loadingBar.className = 'fixed top-0 left-0 w-full h-1 z-[9999]';
  loadingBar.style.width = '0%';
  loadingBar.style.transition = 'width 0.2s ease-out';
  document.body.appendChild(loadingBar);
  requestAnimationFrame(() => { loadingBar.style.width = '70%'; });
}

function hideLoadingBar() {
  const loadingBar = document.getElementById('loading-bar');
  if (loadingBar) {
    loadingBar.style.width = '100%';
    loadingBar.style.transition = 'width 0.3s ease-in, opacity 0.2s 0.3s ease';
    // Use 'transitionend' for robust removal, preventing dependency on hardcoded timings.
    loadingBar.addEventListener('transitionend', () => loadingBar.remove(), { once: true });
  }
}

/**
 * [Private] The core rendering engine. It now accepts an AbortSignal and layout options.
 */
async function _renderScreen(screen, params, signal, layoutOptions = {}) {
  const content = await screen.render(params);

  if (signal.aborted) {
    throw { name: 'AbortError', message: 'DOM update cancelled.' };
  }

  const layoutName = screen.layout || 'AppShellLayout';
  const layoutFunction = Layouts[layoutName];

  if (typeof layoutFunction !== 'function') {
    throw new Error(`Layout "${layoutName}" is not a valid function.`);
  }

  // Pass content and any layout-specific options to the layout function.
  appRoot.innerHTML = layoutFunction(content, layoutOptions);

  // Store the new cleanup function from the newly rendered screen.
  currentScreenCleanup = screen.cleanup || null;

  if (screen.after_render) {
    await screen.after_render(params);
  }
}

// --- Global Router Configuration ---

router.notFound(() => {
  const currentHash = window.location.hash;
  if (currentHash === '' || currentHash === '#') {
    console.log("Router: App root loaded. Defaulting to '/home'.");
    router.navigate('/home');
  } else {
    console.warn(`Router: No route matched for hash '${currentHash}'. Rendering 404 screen.`);
    
    // Use the standard routeHandler to render the NotFoundScreen.
    const notFoundScreenPromise = import('./screens/NotFoundScreen.js');
    routeHandler(notFoundScreenPromise);
    
    // Manually clear active tab state since no route was matched.
    _updateActiveTab(null);
  }
});

router.hooks({
  after: (match) => {
    _updateActiveTab(match);
    window.scrollTo(0, 0);
  }
});

/**
 * Updates the active tab. Uses a cached NodeList for improved performance.
 */
function _updateActiveTab(match) {
  if (!cachedTabLinks) {
    const mainTabs = document.getElementById('main-tabs');
    if (!mainTabs) return;
    cachedTabLinks = mainTabs.querySelectorAll('.tab-link');
  }

  const activeHash = match ? `#${match.route.path}` : null;

  cachedTabLinks.forEach(link => {
    const icon = link.querySelector('ion-icon');
    if (!icon) return;

    const linkHref = link.getAttribute('href');
    const defaultIcon = link.dataset.icon;
    const activeIcon = link.dataset.iconActive;

    if (linkHref === activeHash) {
      link.classList.add('active');
      icon.setAttribute('name', activeIcon);
    } else {
      link.classList.remove('active');
      icon.setAttribute('name', defaultIcon);
    }
  });
}

// --- [PUBLIC API] The Exports for the Application ---

/**
 * The universal route handler with a complete component lifecycle.
 * @param {Promise<object>} screenPromise - A dynamic import() promise for the screen module.
 * @param {object} [params] - The URL parameters from the router.
 * @param {object} [layoutOptions] - Options to pass to the layout function (e.g., for title).
 */
async function routeHandler(screenPromise, params, layoutOptions = {}) {
  // --- LIFECYCLE STEP 1: CLEANUP ---
  currentNavigationController.abort();
  if (typeof currentScreenCleanup === 'function') {
    console.log("Router: Running cleanup for the previous screen.");
    currentScreenCleanup();
    currentScreenCleanup = null;
  }

  // --- LIFECYCLE STEP 2: PREPARE NEW NAVIGATION ---
  const navigationController = new AbortController();
  currentNavigationController = navigationController;
  const signal = navigationController.signal;

  showLoadingBar();

  try {
    // --- LIFECYCLE STEP 3: LOAD & RENDER ---
    const screenModule = await screenPromise;
    const screenComponent = Object.values(screenModule)[0];

    if (!screenComponent || typeof screenComponent.render !== 'function') {
      throw new Error("Invalid screen component loaded from module.");
    }

    await _renderScreen(screenComponent, params, signal, layoutOptions);

  } catch (err) {
    if (err.name === 'AbortError') {
      console.log(`Navigation was cancelled by a newer request.`);
    } else {
      console.error("Failed to load or render screen:", err);
      appRoot.innerHTML = `<div class="text-center p-8 text-red-400"><strong>Error:</strong> Could not load this page. Please try again.</div>`;
    }
  } finally {
    // --- LIFECYCLE STEP 4: FINALIZE ---
    if (!signal.aborted) {
      hideLoadingBar();
    }
  }
}

console.log("🚦 Navigo router initialized and ready.");

export { router, routeHandler };
