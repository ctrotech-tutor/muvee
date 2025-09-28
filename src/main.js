/**
 * @file main.js
 * [UPGRADED] This is the main entry point for the Muvee application.
 * It now handles the entire correct boot sequence:
 * Auth check -> Shell Initialization -> Route Definition -> Router Resolution.
 */

import { auth, onAuthStateChanged } from './lib/firebase.js';
import { store } from './core/store.js';
import { App } from './App.js';
import { router } from './core/router.js';

console.log("🚀 Muvee main app script loaded. Initializing...");

// The Authentication Guard
onAuthStateChanged(auth, (user) => {
  store.setUser(user); // Update the store with the user's status

  const { currentUser } = store.getState();

  // Check for authorization: user must exist AND their email must be verified.
  if (currentUser && currentUser.emailVerified) {
    // --- USER IS AUTHORIZED ---
    console.log(`✅ Authorized. Welcome, ${currentUser.email}! Booting app...`);
    
    // --- [THE NEW, CORRECT BOOT SEQUENCE] ---
    
    // 2. Define all the application routes by calling the App function.
    App();

    // 3. NOW, and only now, it is safe to resolve the router to load the initial screen.
    router.resolve();

  } else {
    // --- USER IS NOT AUTHORIZED ---
    console.warn("🛑 Unauthorized access attempt. Redirecting to login page.");
    window.location.replace('/login');
  }
});
