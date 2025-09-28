/**
 * @file routes.js
 * This file defines the mapping between "pretty URLs" and the actual HTML files to be served.
 * This version is updated to reflect the new file structure where auth pages
 * are located in the /auth/ directory.
 */

export const pageRoutes = [
  // --- Core App Entry ---
  // The main entry point for authenticated users.
  {
    path: '/app',
    file: 'muvee.html',
    description: 'Main application shell for authenticated users.'
  },

  // --- Onboarding and Authentication ---
  // The initial landing/splash screen for all users (remains at the root).
  {
    path: '/',
    file: 'index.html',
    description: 'Splash screen and initial entry point.'
  },
  {
    path: '/login',
    file: 'auth/login.html', // Corrected Path
    description: 'User sign-in page.'
  },
  {
    path: '/register',
    file: 'auth/register.html', // Corrected Path
    description: 'User sign-up page.'
  },
  {
    path: '/pending-verification',
    file: 'auth/pending-verify.html', // Corrected Path
    description: 'Page shown while user needs to verify their email.'
  },

  // --- Password Recovery Flow ---
  {
    path: '/forgot-password',
    file: 'auth/forgot-password.html', // Corrected Path
    description: 'Page to request a password reset link.'
  },
  {
    path: '/reset-password',
    file: 'auth/reset-password.html', // Corrected Path
    description: 'Page where user sets a new password using a token from email.'
  },
];

// Error page routes remain the same.
export const errorRoutes = {
  404: 'public/404.html',
  500: 'public/500.html'
};
