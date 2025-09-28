/**
 * @file cache.js
 * A simple, high-speed in-memory cache for the current session.
 * This acts as the "hot" cache (Layer 1) to make intra-session
 * navigation feel instantaneous.
 */

const memoryCache = new Map();

/**
 * Retrieves an item from the in-memory cache.
 * @param {string} key - The key for the cached item (e.g., an API endpoint).
 * @returns {any|null} The cached data, or null if not found.
 */
export function getFromMemoryCache(key) {
  return memoryCache.get(key) || null;
}

/**
 * Stores an item in the in-memory cache.
 * @param {string} key - The key for the item.
 * @param {any} value - The data to store.
 */
export function setInMemoryCache(key, value) {
  memoryCache.set(key, value);
}
