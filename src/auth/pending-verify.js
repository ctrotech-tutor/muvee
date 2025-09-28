/**
 * @file pending-verify.js
 * This script provides a modern, real-time experience for the email verification page.
 * It transforms the UI into a success state if the user is already verified,
 * providing a superior user experience.
 */

import { auth, onAuthStateChanged, sendEmailVerification } from '../lib/firebase.js';

document.addEventListener('DOMContentLoaded', () => {
  console.log("🚀 DOM fully loaded. Verification script with Success State initializing.");

  // Get all potential DOM elements
  const illustration = document.querySelector('img[alt="Email Verification Illustration"]');
  const mainTitle = document.querySelector('h1');
  const instructionalText = document.querySelector('p.text-accentText');
  const secondaryActions = document.querySelector('.space-y-4'); // The container for the links

  if (!illustration || !mainTitle || !instructionalText || !secondaryActions) {
    console.error("Fatal Error: Could not find all necessary elements.");
    return;
  }

  // --- The UI Transformation Function ---
  const showSuccessState = () => {
    // 1. Change the illustration
    illustration.src = '/assets/illustrations/success.svg';
    illustration.alt = 'Success Illustration';

    // 2. Change the text content
    mainTitle.textContent = 'You are Verified!';
    instructionalText.textContent = 'Your account has been successfully activated. You can now access all the features of Muvee.';

    // 3. Replace the secondary actions with a single "Continue" button
    secondaryActions.innerHTML = `
      <a href="/app" class="inline-block w-full max-w-xs rounded-full h-12 px-5 bg-darkAccent text-white text-base font-bold hover:bg-opacity-80 transition-colors flex items-center justify-center">
        Continue to App
      </a>
    `;
  };

  // --- Main Logic ---
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      // We need the latest user data
      await user.reload();

      if (user.emailVerified) {
        // --- USER IS ALREADY VERIFIED ---
        console.log("✅ User is already verified. Transforming UI to success state.");
        showSuccessState();
      } else {
        // --- USER IS NOT VERIFIED ---
        // The page remains as is, and we set up the "Resend" logic.
        console.log("... User is not verified. Setting up 'Resend' functionality.");
        setupResendLogic(user);
      }
    } else {
      // This is an edge case. User should be logged in to be on this page.
      mainTitle.textContent = 'Error';
      instructionalText.textContent = 'No active user found. Please return to the login page.';
      secondaryActions.innerHTML = `<a href="/login" class="font-bold text-secondaryText">Go to Login</a>`;
    }
  });

  // --- Resend Logic (now in its own function) ---
  const setupResendLogic = (currentUser) => {
    const resendButton = document.getElementById('resend-email-btn');
    if (!resendButton) return;

    resendButton.addEventListener('click', async (event) => {
      event.preventDefault();
      
      resendButton.style.pointerEvents = 'none';
      resendButton.textContent = 'Sending...';

      try {
        await sendEmailVerification(currentUser);
        instructionalText.textContent = 'Success! A new verification link has been sent.';
      } catch (error) {
        instructionalText.textContent = 'Error sending email. Please wait a moment and try again.';
      } finally {
        setTimeout(() => {
          resendButton.style.pointerEvents = 'auto';
          resendButton.textContent = 'Resend Link';
        }, 10000);
      }
    });
  };
});
