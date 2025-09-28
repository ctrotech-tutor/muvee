/**
 * @file start.js
 * This script implements a robust, native-like splash screen flow.
 * It uses a timeout mechanism as a fallback to detect initial network
 * failures, as onAuthStateChanged may not fire at all if the device is offline.
 */

import { auth, onAuthStateChanged } from '../lib/firebase.js';

(function () {
  console.log("🚀 Smart Splash Screen Initialized. Checking auth state...");

  // --- Get DOM Elements ---
  const splashScreen = document.getElementById('splash-screen');
  const welcomeScreen = document.getElementById('welcome-screen');
  const loadingState = document.getElementById('loading-state');
  const errorState = document.getElementById('error-state');
  const retryButton = document.getElementById('retry-btn');

  if (!splashScreen || !welcomeScreen || !loadingState || !errorState || !retryButton) {
    console.error("Fatal Error: Critical splash screen elements not found.");
    return;
  }

  // --- State Management ---
  let authCheckHasResolved = false; // Flag to track if Firebase has responded

  // --- UI Functions ---
  const showErrorState = () => {
    loadingState.style.display = 'none';
    errorState.style.display = 'block';
  };

  const transitionToWelcome = () => {
    splashScreen.classList.add('fade-out');
    splashScreen.addEventListener('animationend', () => {
      splashScreen.style.display = 'none';
      welcomeScreen.style.display = 'flex';
    }, { once: true });
  };

  // --- Main Logic ---

  // Set a timeout as a safety net. If onAuthStateChanged doesn't resolve
  // within a reasonable time, we assume a network issue.
  const networkTimeout = setTimeout(() => {
    if (!authCheckHasResolved) {
      console.warn("Auth check timed out. This usually indicates an offline device or network issue.");
      showErrorState();
    }
  }, 7000); // 7-second timeout is a reasonable wait.

  // The primary listener for authentication state.
  const unsubscribe = onAuthStateChanged(auth, (user) => {
    // If this callback runs, it means we successfully communicated with Firebase.
    if (authCheckHasResolved) return; // Ensure this logic runs only once.
    
    authCheckHasResolved = true;
    clearTimeout(networkTimeout); // We got a response, so we don't need the timeout.
    unsubscribe(); // We only need the initial state, so we unsubscribe to prevent memory leaks.

    // A brief, fixed delay to ensure the splash screen is not just a jarring flash.
    const minimumSplashTime = 500;
    setTimeout(() => {
      if (user) {
        // USER IS LOGGED IN
        console.log(`✅ User found: ${user.email}. Redirecting to main app...`);
        window.location.replace('/app');
      } else {
        // NO USER IS LOGGED IN
        console.log("👋 No active user session. Transitioning to welcome screen.");
        transitionToWelcome();
      }
    }, minimumSplashTime);
  });

  // --- Event Listeners ---
  retryButton.addEventListener('click', () => {
    window.location.reload();
  });

})();
