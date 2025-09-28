/**
 * @file config.js
 * This file serves as the single source of truth for all application-wide
 * configuration, keys, and settings. Centralizing configuration is a best
 * practice for maintainability, security, and readability.
 */

// --- TMDB API Configuration ---
// IMPORTANT: In a real production build, this key would ideally be stored in an
// environment variable and not committed to version control.
export const TMDB_API_KEY = '97b1c29b907f2ae2f996b39d23c68dcc' //'e5f6bbade60493ec2e7b21970790c874'; // Replace with your actual key

export const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
export const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/';

// --- Application Settings ---

/**
 * The duration (in minutes) for which cached API data is considered "fresh".
 * After this period, the app will re-fetch the data from the network.
 * @type {number}
 */
export const CACHE_DURATION_MINUTES = 60;

/**
 * The number of results to fetch per page for paginated API calls,
 * such as "Popular Movies" for our infinite scroll feature.
 * @type {number}
 */
export const RESULTS_PER_PAGE = 20;

/**
 * The delay (in milliseconds) for the debouncing mechanism on the search input.
 * This prevents firing an API call on every single keystroke, improving performance.
 * @type {number}
 */
export const SEARCH_DEBOUNCE_MS = 300;
