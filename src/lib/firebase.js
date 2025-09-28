/**
 * @file firebase.js
 * This file is the central point for all Firebase-related initializations and exports.
 * It initializes Firebase services with robust settings, including multi-tab offline persistence for Firestore.
 */

// --- 1. IMPORT INITIALIZATION FUNCTIONS ---
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js";
import {
  initializeFirestore,
  enableMultiTabIndexedDbPersistence,
  CACHE_SIZE_UNLIMITED
} from "https://www.gstatic.com/firebasejs/12.2.1/firebase-firestore.js";

// --- 2. YOUR FIREBASE CONFIGURATION ---
const firebaseConfig = {
  apiKey: "AIzaSyCmCSgNgh3PpnF82ygTZMpSmi-UuMPzKZg",
  authDomain: "muvee-2bf98.firebaseapp.com",
  databaseURL: "https://muvee-2bf98-default-rtdb.firebaseio.com",
  projectId: "muvee-2bf98",
  storageBucket: "muvee-2bf98.firebasestorage.app",
  messagingSenderId: "1031883011888",
  appId: "1:1031883011888:web:c39fabffc4dea8e3707af5",
  measurementId: "G-MVRS3QV6BV"
};

// --- 3. SINGLETON INITIALIZATION ---
let app, auth, db;

try {
    // Initialize Firebase App
    app = initializeApp(firebaseConfig);

    // Initialize Auth
    auth = getAuth(app);

    // Initialize Firestore with an unlimited cache for robust offline support
    db = initializeFirestore(app, {
        cacheSizeBytes: CACHE_SIZE_UNLIMITED
    });

    // Enable multi-tab offline persistence for a seamless experience across tabs
    enableMultiTabIndexedDbPersistence(db)
        .then(() => {
            console.log("✅ Firestore offline persistence enabled (multi-tab).");
        })
        .catch((err) => {
            if (err.code === 'failed-precondition') {
                console.warn("⚠️ Firestore Persistence failed: This can happen if you have multiple tabs open during initialization. Please close other tabs and refresh.");
            } else if (err.code === 'unimplemented') {
                console.warn("⚠️ Firestore Persistence is not supported by this browser.");
            } else {
                console.error("❌ An error occurred while enabling Firestore persistence:", err);
            }
        });

    console.log("✅ Firebase services initialized successfully.");

} catch (error) {
    console.error("❌ FATAL ERROR: Firebase initialization failed.", error);
    document.body.innerHTML = '<div style="color: white; text-align: center; padding-top: 50px;">Could not connect to required services. Please refresh the page.</div>';
}

// --- 4. EXPORT INITIALIZED SERVICES ---
// We export the initialized instances first.
export { auth, db };

// --- 5. EXPORT HELPER FUNCTIONS FROM THEIR CORRECT MODULES ---
// This section re-exports the functions we need from the SDKs,
// allowing other files to import everything directly from this module.

// Export Auth functions from the Auth SDK
export {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  onAuthStateChanged,
  sendEmailVerification,
  confirmPasswordReset,
  verifyPasswordResetCode,
  signOut
} from "https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js";

// Export Firestore functions from the Firestore SDK
export {
  collection,
  doc,
  setDoc,
  getDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  getDocs,
  writeBatch,
  onSnapshot,
  serverTimestamp,
  orderBy,
  limit
  
} from "https://www.gstatic.com/firebasejs/12.2.1/firebase-firestore.js";
