/**
 * @file cache.js
 * @description A high-performance, time-based, in-memory caching module for the API.
 * This module provides a fast, dependency-free caching solution that is crucial
 * for minimizing redundant scraping operations and ensuring fast API response times.
 */

import { config } from './config.js';
import logger from '../logger.js';

// Using a Map is generally more performant for scenarios with frequent
// additions and deletions compared to a plain object.
const cache = new Map();

/**
 * Initializes the cache system. This function is called once when the API starts.
 * It also schedules a periodic cleanup task to prevent the cache from growing indefinitely.
 */
export function initCache() {
  // Set up an interval to periodically sweep for and remove expired entries.
  // This acts as a garbage collector for our cache.
  setInterval(cleanupExpired, 60 * 60 * 1000); // Run cleanup every hour.
  logger.info('[Cache] In-memory cache system initialized.');
}

/**
 * Stores a value in the cache with a specific key and a Time-To-Live (TTL).
 *
 * @param {string} key - The unique identifier for the cache entry (e.g., "stream:movie:12345").
 * @param {any} value - The data to be stored (e.g., the JSON object with stream links).
 */
export function set(key, value) {
  const ttl = config.cacheTTL; // Get TTL from our central configuration.
  const expires = Date.now() + ttl;
  cache.set(key, { value, expires });
  logger.info(`[Cache] SET: key="${key}" (TTL: ${ttl / 1000 / 60} mins)`);
}

/**
 * Retrieves a value from the cache.
 * It automatically handles expiration checks. If an item is expired, it is
 * removed from the cache and null is returned, triggering a "cache miss".
 *
 * @param {string} key - The key of the item to retrieve.
 * @returns {any|null} The cached value if it exists and is not expired, otherwise null.
 */
export function get(key) {
  const entry = cache.get(key);

  // Case 1: Cache Miss - The key does not exist.
  if (!entry) {
    logger.warn(`[Cache] MISS: key="${key}"`);
    return null;
  }

  // Case 2: Cache Expired - The key exists but its TTL has passed.
  if (Date.now() > entry.expires) {
    logger.warn(`[Cache] EXPIRED: key="${key}"`);
    cache.delete(key); // Proactively remove the expired entry.
    return null;
  }

  // Case 3: Cache Hit - The key exists and is valid.
  logger.success(`[Cache] HIT: key="${key}"`);
  return entry.value;
}

/**
 * Internal function to sweep the entire cache and remove all expired entries.
 * This prevents memory leaks over time from keys that are set but never retrieved again.
 */
function cleanupExpired() {
  const now = Date.now();
  let cleanedCount = 0;
  for (const [key, entry] of cache.entries()) {
    if (now > entry.expires) {
      cache.delete(key);
      cleanedCount++;
    }
  }
  if (cleanedCount > 0) {
    logger.info(`[Cache] Housekeeping: Cleaned up ${cleanedCount} expired entries.`);
  }
}
