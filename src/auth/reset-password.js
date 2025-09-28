/**
 * @file reset-password.js
 * This script handles the multi-state logic for the reset-password.html page.
 * It verifies the reset code, handles invalid/expired links, allows the user
 * to set a new password, and confirms success.
 */

import { Ctrovalidate, LogLevel } from '../../ctrovalidate/index.js';
import { auth, verifyPasswordResetCode, confirmPasswordReset } from '../lib/firebase.js';

document.addEventListener('DOMContentLoaded', () => {
  console.log("🚀 DOM fully loaded. Multi-state Reset Password script initializing.");

  // 1. Get All DOM Elements
  const form = document.getElementById('reset-password-form');
  const mainContent = document.querySelector('.relative.z-10.flex-grow');
  const header = document.querySelector('header h1');
  const illustration = document.querySelector('img[alt="Reset Password Illustration"]');
  const messageContainer = document.getElementById('firebase-message-container');
  const footerActions = document.querySelector('.relative.z-10.p-4.bg-primary');
  const passwordInput = document.getElementById('password');
  const togglePasswordButton = document.getElementById('toggle-password');

  let oobCode = null; // To store the valid oobCode from the URL

  // 2. UI Transformation Functions
  const showLoadingState = (message) => {
    form.style.display = 'none';
    footerActions.style.display = 'none';
    messageContainer.innerHTML = `<p class="text-center text-accentText">${message}</p>`;
  };

  const showInvalidLinkState = () => {
    header.textContent = 'Link Invalid';
    illustration.src = '/assets/illustrations/error.svg';
    illustration.alt = 'Error Illustration';
    form.style.display = 'none';
    messageContainer.innerHTML = `<p class="text-center text-red-400">This password reset link is invalid or has expired. Please request a new one.</p>`;
    footerActions.innerHTML = `
      <a href="/forgot-password" class="flex w-full items-center justify-center rounded-full h-12 px-5 bg-darkAccent text-white text-base font-bold hover:bg-opacity-80 transition-colors">
        <span>Request New Link</span>
      </a>
    `;
    footerActions.style.display = 'block';
  };

  const showReadyState = () => {
    form.style.display = 'block';
    footerActions.style.display = 'block';
    messageContainer.innerHTML = '';
  };

  const showSuccessState = () => {
    header.textContent = 'Password Updated!';
    illustration.src = '/assets/illustrations/success.svg';
    illustration.alt = 'Success Illustration';
    form.style.display = 'none';
    messageContainer.innerHTML = `<p class="text-center text-green-400">Your password has been successfully updated. You can now log in with your new password.</p>`;
    footerActions.innerHTML = `
      <a href="/login" class="flex w-full items-center justify-center rounded-full h-12 px-5 bg-darkAccent text-white text-base font-bold hover:bg-opacity-80 transition-colors">
        <span>Proceed to Login</span>
      </a>
    `;
  };

  // 3. Main Initialization Logic
  const initialize = async () => {
    showLoadingState('Verifying your link...');
    
    const urlParams = new URLSearchParams(window.location.search);
    oobCode = urlParams.get('oobCode');

    if (!oobCode) {
      showInvalidLinkState();
      return;
    }

    try {
      await verifyPasswordResetCode(auth, oobCode);
      console.log("✅ oobCode is valid.");
      showReadyState(); // Happy Path: Show the form
    } catch (error) {
      console.error("Invalid oobCode:", error.code);
      showInvalidLinkState(); // Error Path: Show invalid link UI
    }
  };

  // 4. Form Submission Logic
  const validator = new Ctrovalidate(form, { logLevel: LogLevel.NONE, realTime: true });
  Ctrovalidate.addRule('strongPassword', (value) => /(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}/.test(value), 'Use 8+ chars with upper, lower, and number.');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    messageContainer.innerHTML = '';

    const isFormValid = await validator.validate();
    if (!isFormValid || !oobCode) return;

    const submitButton = footerActions.querySelector('button');
    submitButton.disabled = true;
    submitButton.innerHTML = `<span>Saving...</span>`;

    try {
      await confirmPasswordReset(auth, oobCode, passwordInput.value);
      console.log("✅ Password has been reset successfully.");
      showSuccessState();
    } catch (error) {
      console.error("Error confirming password reset:", error.code);
      messageContainer.innerHTML = `<p class="text-center text-red-400">An error occurred. Please try again.</p>`;
      submitButton.disabled = false;
      submitButton.innerHTML = `<span>Save New Password</span>`;
    }
  });

  // Password Toggle
  if (togglePasswordButton) {
    togglePasswordButton.addEventListener('click', () => {
      const isPassword = passwordInput.getAttribute('type') === 'password';
      passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
      togglePasswordButton.querySelector('ion-icon').setAttribute('name', isPassword ? 'eye-off-outline' : 'eye-outline');
    });
  }

  // --- Start the process ---
  initialize();
});


