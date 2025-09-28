/**
 * @file Drawer.js
 * A modern, high-performance, gesture-driven drawer component.
 * It uses Hammer.js for fluid, interruptible gestures, velocity-based flicks,
 * and surgically disables background scroll and pull-to-refresh only when active,
 * ensuring a smooth, reliable, and native-like user experience.
 */

// --- Private State & Constants ---
let drawerContainer = null;
let drawerContent = null;
let drawerOverlay = null;
let hammerInstance = null;
let isOpen = false;
const PULL_THRESHOLD = 70; // Min distance in pixels to drag down to close
const FLICK_VELOCITY_THRESHOLD = 0.4; // Min velocity to "flick" closed

// --- Private Helper Functions ---

/**
 * Initializes Hammer.js for gesture detection on the drawer.
 */
function setupGestures() {
  if (!drawerContent) return;

  hammerInstance = new Hammer(drawerContent);

  // Configure Hammer to detect vertical panning with a small threshold.
  hammerInstance.get('pan').set({ direction: Hammer.DIRECTION_VERTICAL, threshold: 10 });

  // On pan start, disable CSS transitions for a direct 1:1 drag feel.
  hammerInstance.on('panstart', () => {
    drawerContent.style.transition = 'none';
  });

  // As the user's finger moves, update the drawer's position.
  hammerInstance.on('panmove', (ev) => {
    // Only allow panning downwards to prevent dragging the drawer off-screen upwards.
    if (ev.deltaY > 0) {
      drawerContent.style.transform = `translateY(${ev.deltaY}px)`;
    }
  });

  // When the user lifts their finger, decide whether to close or snap back.
  hammerInstance.on('panend', (ev) => {
    // Re-enable CSS transitions for a smooth animation.
    drawerContent.style.transition = 'transform 0.3s ease-out';

    const wasFlicked = ev.velocityY > FLICK_VELOCITY_THRESHOLD;
    const passedThreshold = ev.deltaY > PULL_THRESHOLD;

    // If the user flicked it or dragged it far enough, close it.
    if (wasFlicked || passedThreshold) {
      closeDrawer();
    } else {
      // Otherwise, snap it back to the fully open position.
      drawerContent.style.transform = 'translateY(0)';
    }
  });
}

/**
 * Safely destroys the Hammer.js instance to prevent memory leaks.
 */
function destroyGestures() {
  if (hammerInstance) {
    hammerInstance.destroy();
    hammerInstance = null;
  }
}

// --- Public API Functions ---

/**
 * Creates and opens the drawer with the provided HTML content.
 * @param {string} contentHTML - The HTML to be injected into the drawer.
 */
export function openDrawer(contentHTML) {
  if (isOpen) return;
  isOpen = true;

  drawerContainer = document.createElement('div');
  drawerContainer.id = 'drawer-container';
  drawerContainer.className = 'fixed inset-0 z-[100]'; // Use a high z-index

  drawerContainer.innerHTML = `
    <div id="drawer-overlay" class="absolute inset-0 bg-black/60 backdrop-blur-sm opacity-0 transition-opacity duration-300"></div>
    <div id="drawer-content" class="absolute bottom-0 left-0 right-0 bg-secondary rounded-t-2xl p-4 transform translate-y-full transition-transform duration-300 ease-out touch-none" style="min-height: 40vh; max-height: 90vh;">
      <div class="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-ratingBox mb-4"></div>
      <div id="drawer-inner-content" class="overflow-y-auto" style="max-height: calc(90vh - 50px);">
        ${contentHTML}
      </div>
    </div>
  `;
  document.body.appendChild(drawerContainer);

  // Surgically disable background scroll AND pull-to-refresh.
  document.documentElement.style.overscrollBehaviorY = 'contain';
document.body.style.overscrollBehaviorY = 'contain';
document.body.style.overflow = 'hidden';

  drawerContent = document.getElementById('drawer-content');
  drawerOverlay = document.getElementById('drawer-overlay');

  // Animate the drawer into view.
  requestAnimationFrame(() => {
    drawerOverlay.style.opacity = '1';
    drawerContent.style.transform = 'translateY(0)';
  });

  // Setup event listeners for closing and gestures.
  drawerOverlay.addEventListener('click', closeDrawer);
  setupGestures();
}

/**
 * Closes and cleans up the drawer component.
 */
export function closeDrawer() {
  if (!isOpen) return;
  isOpen = false;

  // Clean up gestures immediately to prevent user input conflicts.
  destroyGestures();

  // Animate the drawer out of view.
  if (drawerOverlay) drawerOverlay.style.opacity = '0';
  if (drawerContent) drawerContent.style.transform = 'translateY(100%)';

  // Wait for the animation to finish before removing the element from the DOM.
  setTimeout(() => {
    if (drawerContainer) drawerContainer.remove();

    // Restore default scroll and pull-to-refresh behavior for the entire page.
    document.documentElement.style.overscrollBehaviorY = 'auto';
document.body.style.overscrollBehaviorY = 'auto';
document.body.style.overflow = 'auto';

    // Reset all state variables to ensure a clean state for the next open.
    drawerContainer = null;
    drawerContent = null;
    drawerOverlay = null;
  }, 300); // This duration must match the CSS transition duration.
}
