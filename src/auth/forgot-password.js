/**
 * @file forgot-password.js
 * This script handles the logic for the forgot-password.html page.
 * It provides a modern UX for sending a password reset email, including
 * an actionable success-state UI transformation.
 */

// 1. Import dependencies
import { Ctrovalidate, LogLevel } from '../../ctrovalidate/index.js';
import { auth, sendPasswordResetEmail } from '../lib/firebase.js';

document.addEventListener('DOMContentLoaded', () => {
  console.log("🚀 DOM fully loaded. Forgot Password script initializing.");

  // 2. Get All DOM Elements
  const form = document.getElementById('forgot-password-form');
  if (!form) {
    console.error("Fatal Error: Could not find #forgot-password-form. Script will not run.");
    return;
  }

  const emailInput = document.getElementById('email');
  // Get the container of the submit button to replace it
  const footerActionsContainer = document.querySelector('.relative.z-10.p-4.bg-primary');
  const messageContainer = document.getElementById('firebase-message-container');
  const illustration = document.querySelector('img[alt="Forgot Password Illustration"]');
  const header = document.querySelector('header');
  const explanatoryText = document.querySelector('p.text-accentText');

  const interactiveElements = [emailInput, footerActionsContainer.querySelector('button'), document.querySelector('a[href="/login"]')].filter(Boolean);

  // 3. Helper Functions for UX

  const setFormLoading = (isLoading) => {
    const submitButton = footerActionsContainer.querySelector('button');
    if (isLoading) {
      interactiveElements.forEach(el => el.disabled = true);
      submitButton.innerHTML = `
        <div class="flex items-center justify-center">
          <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>Sending Link...</span>
        </div>
      `;
    } else {
      interactiveElements.forEach(el => el.disabled = false);
      submitButton.innerHTML = '<span>Send Reset Link</span>';
    }
  };

  const displayError = (message) => {
    messageContainer.innerHTML = `
      <div class="w-full p-3 bg-red-900/50 text-red-300 border border-red-700 rounded-lg text-sm flex items-center gap-2">
        <ion-icon name="alert-circle-outline" class="text-xl flex-shrink-0"></ion-icon>
        <span>${message}</span>
      </div>
    `;
  };

  // --- The "Success State" Transformation (IMPROVED) ---
  const showSuccessState = (email) => {
    // Hide the original form and header
    form.style.display = 'none';
    header.style.display = 'none';

    // Change illustration and text
    illustration.src = '/assets/illustrations/pending-verify.svg';
    illustration.alt = 'Email Sent Illustration';
    explanatoryText.innerHTML = `
      <h1 class="text-3xl font-extrabold text-white mb-4">Check Your Inbox</h1>
      <p>A password reset link has been successfully sent to <strong class="text-secondaryText">${email}</strong>. Please follow the instructions in the email.</p>
    `;

    // Replace the original button with a "Back to Login" button
    footerActionsContainer.innerHTML = `
      <a href="/login" class="flex w-full items-center justify-center rounded-full h-12 px-5 bg-darkAccent text-white text-base font-bold hover:bg-opacity-80 transition-colors">
        <span>Back to Login</span>
      </a>
    `;
  };

  // 4. Initialize Ctrovalidate
  const validator = new Ctrovalidate(form, {
    logLevel: LogLevel.NONE,
    realTime: true
  });

  // 5. Main Logic
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    messageContainer.innerHTML = '';

    const isFormValid = await validator.validate();
    if (!isFormValid) return;

    setFormLoading(true);
    const email = emailInput.value;

    try {
      await sendPasswordResetEmail(auth, email);
      console.log("✅ Password reset email process completed for:", email);
      showSuccessState(email);

    } catch (error) {
      console.error("Firebase password reset error:", error.code, error.message);
      let friendlyMessage;
      switch (error.code) {
        case 'auth/network-request-failed':
          friendlyMessage = 'Network error. Please check your internet connection and try again.';
          break;
        default:
          friendlyMessage = 'An unexpected error occurred. Please try again later.';
      }
      displayError(friendlyMessage);
      setFormLoading(false); // Only restore form on error
    }
    // No 'finally' block needed here because we only want to restore the form on error.
  });
});
