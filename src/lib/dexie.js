/**
 * @file dexie.js
 * This service module manages the application's offline cache using Dexie.js,
 * a powerful wrapper for IndexedDB. It's responsible for storing and
 * retrieving API data to make the app faster and available offline.
 * THIS IS THE CORRECTED VERSION with all necessary export functions.
 */

import { CACHE_DURATION_MINUTES } from './config.js';

// --- Database Definition ---

const db = new Dexie('MuveeDB');

// Define the database schema.
db.version(1).stores({
  movies: 'id, title', // A general table to store movie details by their ID.
  cache: 'category, timestamp', // A table to track when we last fetched each category. Using 'category' as the primary key.
  lists: '++id, category, movieId', // A table to store the order of movies in lists like "trending".
  genericCache: 'key, timestamp',
});


// --- Public Caching Functions ---

/**
 * Caches a list of movies for a specific category (e.g., 'trending').
 * This is a robust transaction that saves the movies and updates the cache timestamp.
 * @param {string} category - The category name (e.g., 'trending', 'popular_p1').
 * @param {Array<object>} movies - The array of normalized movie objects to cache.
 */
export async function cacheMovieList(category, movies) {
  try {
    await db.transaction('rw', db.movies, db.cache, db.lists, async () => {
      await db.lists.where('category').equals(category).delete();
      await db.movies.bulkPut(movies);
      const listItems = movies.map(movie => ({ category, movieId: movie.id }));
      await db.lists.bulkPut(listItems);
      await db.cache.put({ category, timestamp: Date.now() });
    });
    console.log(`✅ Dexie: Successfully cached ${movies.length} movies for category: ${category}`);
  } catch (error) {
    console.error(`Dexie: Failed to cache movie list for ${category}.`, error);
  }
}

/**
 * Retrieves a cached list of movies for a specific category.
 * It also checks if the cache is still fresh based on our config.
 * @param {string} category - The category name to retrieve (e.g., 'trending').
 * @returns {Promise<Array<object>|null>} An array of movie objects if a fresh cache exists, otherwise null.
 */
export async function getCachedMovieList(category) {
  const cacheEntry = await db.cache.get(category);

  if (!cacheEntry) {
    console.log(`Dexie: No cache found for category: ${category}`);
    return null;
  }

  const now = Date.now();
  const cacheAge = (now - cacheEntry.timestamp) / 1000 / 60;

  if (cacheAge > CACHE_DURATION_MINUTES) {
    console.log(`Dexie: Cache for ${category} is stale (age: ${cacheAge.toFixed(1)} mins).`);
    return null;
  }

  const listItems = await db.lists.where('category').equals(category).toArray();
  const movieIds = listItems.map(item => item.movieId);
  const movies = await db.movies.where('id').anyOf(movieIds).toArray();
  const orderedMovies = movieIds.map(id => movies.find(m => m.id === id)).filter(Boolean); // .filter(Boolean) to remove any undefined entries

  console.log(`✅ Dexie: Found ${orderedMovies.length} fresh cached movies for ${category}.`);
  return orderedMovies;
}

/**
 * Caches a single movie object.
 * @param {object} movie - The normalized movie object to cache.
 */
export async function cacheMovie(movie) {
  try {
    // The category for a single movie cache entry is `movie_{id}`
    const category = `movie_${movie.id}`;
    await db.transaction('rw', db.movies, db.cache, async () => {
        await db.movies.put(movie);
        await db.cache.put({ category, timestamp: Date.now() });
    });
    console.log(`✅ Dexie: Successfully cached movie: ${movie.title}`);
  } catch (error) {
    console.error(`Dexie: Failed to cache movie ${movie.id}.`, error);
  }
}

/**
 * Retrieves a single cached movie by its ID.
 * Checks if the cache for this specific movie is still fresh.
 * @param {number} movieId - The ID of the movie to retrieve.
 * @returns {Promise<object|null>} The movie object if a fresh cache exists, otherwise null.
 */
export async function getCachedMovie(movieId) {
  const category = `movie_${movieId}`;
  const cacheEntry = await db.cache.get(category);

  if (!cacheEntry) {
    return null;
  }

  const now = Date.now();
  const cacheAge = (now - cacheEntry.timestamp) / 1000 / 60;

  if (cacheAge > CACHE_DURATION_MINUTES) {
    console.log(`Dexie: Cache for movie ${movieId} is stale.`);
    return null;
  }

  const movie = await db.movies.get(movieId);
  if (movie) {
    console.log(`✅ Dexie: Found fresh cached movie: ${movie.title}`);
  }
  return movie;
}

/**
 * [NEW] Caches a generic item (like an array of videos) by a key.
 * @param {string} key - The unique key for the item.
 * @param {any} data - The data to be cached.
 */
export async function cacheItem(key, data) {
  try {
    await db.genericCache.put({ key, data, timestamp: Date.now() });
    console.log(`DEXIE CACHE: Saved item with key "${key}".`);
  } catch (error) {
    console.error(`Dexie: Failed to cache item with key "${key}".`, error);
  }
}

/**
 * [NEW] Retrieves a generic cached item by its key.
 * @param {string} key - The unique key for the item.
 * @returns {Promise<any|null>} The cached data object (with timestamp), or null if not found.
 */
export async function getCachedItem(key) {
  try {
    const item = await db.genericCache.get(key);
    if (item) {
      console.log(`DEXIE CACHE HIT: Found item with key "${key}".`);
      return item;
    }
    return null;
  } catch (error) {
    console.error(`Dexie: Failed to retrieve item with key "${key}".`, error);
    return null;
  }
}
