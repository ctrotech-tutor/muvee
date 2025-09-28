/**
 * @file tailwindConfig.js
 * This file contains the shared Tailwind CSS configuration for the entire Muvee application.
 * By centralizing it here, we can ensure a consistent design system across all pages
 * (index.html, login.html, muvee.html, etc.) without duplicating code.
 */

// The configuration object that will be read by the Tailwind CDN script.
tailwind.config = {
  theme: {
    extend: {
      // Your custom color palette for the Muvee brand.
      colors: {
        primary: "#030014",
        secondary: "#151312",
        ratingBox: "#221F3D",
        searchBar: "#0F0D23",
        text: "#9CA4AB",
        darkAccent: "#AB8BFF",
        accentText: "#A8B5DB",
        secondaryText: "#D6C7FF",
      },
      // We can also define standard font families here for consistency.
      fontFamily: {
        sans: ['Inter', 'sans-serif'], // Example: Using the 'Inter' font.
      },
    },
  },
};


