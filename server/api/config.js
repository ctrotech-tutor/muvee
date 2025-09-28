/**
 * @file config.js
 * @description Central configuration for the Muvee Streaming API.
 * All major settings like provider priority, cache settings, and timeouts
 * should be managed from here.
 */

export const config = {
  // --- Provider Settings ---
  // The order of providers determines their priority.
  // The orchestrator will try them in this sequence.
  providers: [
    'zoro',
    'flixhq',
    'gomovies',
  ],

  // --- Caching Settings ---
  // Default Time-To-Live (TTL) for cached stream links in milliseconds.
  // 4 hours = 4 * 60 minutes * 60 seconds * 1000 ms
  cacheTTL: 4 * 60 * 60 * 1000,

  // --- Network Settings ---
  // Timeout for a single provider scrape attempt in milliseconds.
  // If a provider takes longer than this, the orchestrator will give up and try the next one.
  providerTimeout: 15000, // 15 seconds

  // --- API Server Settings ---
  port: process.env.API_PORT || 3001,
  apiVersion: 'v1',
};
