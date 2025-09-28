/**
 * @file App.js
 * @description [FINAL, PRODUCTION-READY] This file defines the application's routes.
 * It uses the universal `routeHandler` from the router module for all page rendering,
 * ensuring a consistent and robust loading experience.
 */

// 1. Import the router instance and the universal routeHandler.
import { router, routeHandler } from './core/router.js';
import { gridConfig } from './core/screens/GridScreen.js';

/**
 * The main application function. Its sole responsibility is to
 * configure the routes for the application.
 */
export function App() {
  console.log("🎬 App component initialized. Defining routes...");

  // 2. Define the application's routes by passing the dynamic import()
  //    promise directly to the routeHandler.
  router.on({
    // Main navigation routes
    '/home': () => routeHandler(import('./core/screens/HomeScreen.js')),
    '/tv': () => routeHandler(import('./core/screens/TvScreen.js')),
    '/search': () => routeHandler(import('./core/screens/SearchScreen.js')),
    '/watchlist': () => routeHandler(import('./core/screens/WatchlistScreen.js')),
    '/profile': () => routeHandler(import('./core/screens/ProfileScreen.js')),

    // Parameterized routes for detail pages and grids
    '/movie/:id': ({ data }) => routeHandler(import('./core/screens/MovieDetailsScreen.js'), data),
    '/tv/:id': ({ data }) => routeHandler(import('./core/screens/TvDetailsScreen.js'), data),
    '/genre/:id': ({ data }) => routeHandler(import('./core/screens/GenreScreen.js'), data),
    '/grid/:type': ({ data }) => {
      const config = gridConfig[data.type] || { title: 'Grid' };
      routeHandler(import('./core/screens/GridScreen.js'), data, { title: config.title });
    },
    '/person/:id': ({ data }) => routeHandler(import('./core/screens/PersonDetailsScreen.js'), data),
    '/movie/:id/cast': ({ data }) => routeHandler(import('./core/screens/CastScreen.js'), data),
    '/player/movie/:id': ({ data }) => routeHandler(import('./core/screens/FullScreenPlayer.js'), { ...data, type: 'movie' }),
    '/player/tv/:id/:season/:episode': ({ data }) => routeHandler(import('./core/screens/FullScreenPlayer.js'), { ...data, type: 'tv' }),
  });

  // Note: The logic for handling the initial load (at '/app') is now correctly
  // handled by the router's `notFound` method, so no '/' route is needed here.
  // The router.resolve() call in main.js triggers this entire process.
}
