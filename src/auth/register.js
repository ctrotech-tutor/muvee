/**
 * @file register.js
 * This script handles the logic for the register.html page. It creates a new user
 * with Firebase Auth, creates a corresponding user document in Firestore according
 * to our defined schema, and handles the email verification flow.
 */

// 1. Import dependencies
import { Ctrovalidate, LogLevel } from '../../ctrovalidate/index.js';
import {
  auth,
  db,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  doc,
  setDoc
} from '../lib/firebase.js';

// --- Main execution block ---
document.addEventListener('DOMContentLoaded', () => {
  console.log("🚀 DOM fully loaded. Register script initializing (with Firestore).");

  // 2. Get All DOM Elements
  const registerForm = document.getElementById('register-form');
  if (!registerForm) {
    console.error("Fatal Error: Could not find #register-form. Script will not run.");
    return;
  }

  const usernameInput = document.getElementById('username');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const passwordConfirmInput = document.getElementById('password-confirm');
  const submitButton = document.getElementById('submitBtn');
  const firebaseErrorContainer = document.getElementById('firebase-error-message-container');
  const togglePasswordButton = document.getElementById('toggle-password');

  const interactiveElements = [
    usernameInput,
    emailInput,
    passwordInput,
    passwordConfirmInput,
    submitButton,
    togglePasswordButton,
    document.querySelector('a[href="/"]'),
    document.querySelector('a[href="/login"]')
  ].filter(Boolean);

  // 3. Helper Functions for UX
  const setFormLoading = (isLoading) => {
    if (isLoading) {
      interactiveElements.forEach(el => el.disabled = true);
      submitButton.innerHTML = `
        <div class="flex items-center justify-center">
          <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>Creating Account...</span>
        </div>
      `;
    } else {
      interactiveElements.forEach(el => el.disabled = false);
      submitButton.innerHTML = '<span>Create Account</span>';
    }
  };

  const displayError = (message) => {
    firebaseErrorContainer.innerHTML = `
      <div class="w-full p-3 bg-red-900/50 text-red-300 border border-red-700 rounded-lg text-sm flex items-center gap-2">
        <ion-icon name="alert-circle-outline" class="text-xl flex-shrink-0"></ion-icon>
        <span>${message}</span>
      </div>
    `;
  };

  // 4. Custom Validation Rules for Ctrovalidate
  Ctrovalidate.addRule(
    'strongPassword',
    (value) => /(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}/.test(value),
    'Password must be 8+ characters with a number, lowercase, and uppercase letter.'
  );

  // 5. Initialize Ctrovalidate
  const validator = new Ctrovalidate(registerForm, {
    logLevel: LogLevel.DEBUG,
    realTime: true
  });

  // 6. Main Logic

  // --- Form Submit Handler ---
  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    firebaseErrorContainer.innerHTML = '';

    const isFormValid = await validator.validate();
    if (!isFormValid) return;

    setFormLoading(true);

    const email = emailInput.value;
    const password = passwordInput.value;
    const username = usernameInput.value;

    try {
      // Step 1: Create the user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      console.log("✅ Firebase Auth user created:", user.uid);

      // Step 2: Create the user document in Firestore according to our new schema
      const userDocRef = doc(db, "users", user.uid);
      await setDoc(userDocRef, {
        uid: user.uid,
        username: username,
        email: email,
        createdAt: new Date(), // Use server timestamp in production, but this is fine for now
        profileImageUrl: null, // Initialize as null
        preferences: {
          theme: "dark", // Default theme
          autoplayTrailers: true
        }
      });
      console.log("✅ User document created in Firestore.");

      // Step 3: Send the verification email
      await sendEmailVerification(user);
      console.log("✅ Verification email sent.");

      // Step 4: Redirect to the pending verification page
      window.location.href = `pending-verify?email=${encodeURIComponent(email)}`;


    } catch (error) {
      console.error("Firebase registration error:", error.code, error.message);
      let friendlyMessage;
      switch (error.code) {
        case 'auth/email-already-in-use':
          friendlyMessage = 'This email address is already in use. Please try logging in.';
          break;
        case 'auth/weak-password':
          friendlyMessage = 'The password is too weak. Please choose a stronger one.';
          break;
        case 'auth/network-request-failed':
          friendlyMessage = 'Network error. Please check your internet connection.';
          break;
        default:
          friendlyMessage = 'An unexpected error occurred. Please try again.';
      }
      displayError(friendlyMessage);
    } finally {
      setFormLoading(false);
    }
  });

  // --- Password Visibility Toggle ---
  if (togglePasswordButton && passwordInput) {
    togglePasswordButton.addEventListener('click', () => {
      const isPassword = passwordInput.getAttribute('type') === 'password';
      passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
      togglePasswordButton.querySelector('ion-icon').setAttribute('name', isPassword ? 'eye-off-outline' : 'eye-outline');
    });
  }
});


