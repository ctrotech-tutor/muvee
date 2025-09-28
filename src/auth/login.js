/**
 * @file login.js
 * This script handles all logic for the login.html page.
 * It is wrapped in a DOMContentLoaded listener to prevent "cannot set property of null" errors.
 */

// Import dependencies at the top level
import { Ctrovalidate, LogLevel } from '../../ctrovalidate/index.js';
import { auth, signInWithEmailAndPassword } from '../lib/firebase.js';

// --- Main execution block ---
// We wrap EVERYTHING that interacts with the DOM inside this event listener.
document.addEventListener('DOMContentLoaded', () => {
  console.log("🚀 DOM fully loaded. Login script initializing (Final Corrected Version).");

  // 1. Get All DOM Elements (Now safe to do)
  const loginForm = document.getElementById('login-form');
  
  // CRITICAL FIX: Check if the form exists before proceeding.
  if (!loginForm) {
    console.error("Fatal Error: Could not find the #login-form element. Script will not run.");
    return;
  }

  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const submitButton = document.getElementById('submitBtn'); // This is now safe
  const rememberMeCheckbox = document.querySelector('#remember-me');
  const firebaseErrorContainer = document.getElementById('firebase-error-message-container');
  const togglePasswordButton = document.getElementById('toggle-password');

  const interactiveElements = [
    emailInput,
    passwordInput,
    submitButton,
    rememberMeCheckbox,
    togglePasswordButton,
    document.querySelector('a[href="/"]'),
    document.querySelector('a[href="/forgot-password"]'),
    document.querySelector('a[href="/register"]')
  ].filter(Boolean);

  // 2. Helper Functions for UX
  const setFormLoading = (isLoading) => {
    // This function is now safe because `submitButton` is guaranteed to exist.
    if (isLoading) {
      interactiveElements.forEach(el => el.disabled = true);
      submitButton.innerHTML = `
        <div class="flex items-center justify-center">
          <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>Signing In...</span>
        </div>
      `;
    } else {
      interactiveElements.forEach(el => el.disabled = false);
      submitButton.innerHTML = '<span>Sign In</span>';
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

  // 3. "Remember Me" Functionality
  const REMEMBER_ME_KEY = 'muvee_rememberedEmail';
  const applyRememberMe = () => {
    const rememberedEmail = localStorage.getItem(REMEMBER_ME_KEY);
    if (rememberedEmail) {
      emailInput.value = rememberedEmail;
      rememberMeCheckbox.checked = true;
    }
  };

  // 4. Initialize Ctrovalidate
  const validator = new Ctrovalidate(loginForm, {
    logLevel: LogLevel.NONE,
    realTime: true
  });

  // 5. Main Logic
  applyRememberMe();

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    firebaseErrorContainer.innerHTML = '';

    const isFormValid = await validator.validate();
    if (!isFormValid) return;

    setFormLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, emailInput.value, passwordInput.value);

      if (rememberMeCheckbox.checked) {
        localStorage.setItem(REMEMBER_ME_KEY, emailInput.value);
      } else {
        localStorage.removeItem(REMEMBER_ME_KEY);
      }

      if (!userCredential.user.emailVerified) {
        window.location.href = `/pending-verify?email=${encodeURIComponent(emailInput.value)}`;
        return;
      }

      window.location.href = '/app';

    } catch (error) {
      console.error("Firebase sign-in error:", error.code, error.message);
      let friendlyMessage;
      switch (error.code) {
        case 'auth/invalid-credential':
          friendlyMessage = 'Invalid email or password. Please check your credentials.';
          break;
        case 'auth/network-request-failed':
          friendlyMessage = 'Network error. Please check your internet connection and try again.';
          break;
        default:
          friendlyMessage = 'An unexpected error occurred. Please try again later.';
      }
      displayError(friendlyMessage);
    } finally {
      setFormLoading(false);
    }
  });

  if (togglePasswordButton && passwordInput) {
    togglePasswordButton.addEventListener('click', () => {
      const isPassword = passwordInput.getAttribute('type') === 'password';
      passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
      togglePasswordButton.querySelector('ion-icon').setAttribute('name', isPassword ? 'eye-off-outline' : 'eye-outline');
    });
  }
});
