/**
 * @file orchestrator.js
 * @description The brain of the API. It orchestrates the process of fetching stream links.
 * It manages caching, provider selection, and fallback logic to ensure reliability.
 */

import { config } from './config.js';
import logger from '../logger.js';
import * as cache from './cache.js';
import { MOVIES, ANIME } from '@consumet/extensions';

// --- Provider Initialization ---
// We initialize all potential providers here. The orchestrator will decide which one to use.
const providers = {
  // Note: Zoro is technically an ANIME provider in the library, but it has a vast library of movies and TV shows.
  zoro: new ANIME.Zoro(),
  flixhq: new MOVIES.FlixHQ(),
  gomovies: new MOVIES.Goku(),
};

/**
 * Generates a unique cache key for a given content request.
 * @param {object} params - The request parameters.
 * @param {string} params.type - 'movie' or 'tv'.
 * @param {string} params.id - The TMDB ID.
 * @param {string} [params.season] - The season number for TV shows.
 * @param {string} [params.episode] - The episode number for TV shows.
 * @returns {string} A unique key for the cache.
 */
function generateCacheKey({ type, id, season, episode }) {
  if (type === 'tv') {
    return `stream:${type}:${id}:s${season}:e${episode}`;
  }
  return `stream:${type}:${id}`;
}

/**
 * The main function to get stream links for a given piece of content.
 * It handles caching, provider iteration, and error handling.
 *
 * @param {object} params - The request parameters.
 * @returns {Promise<object|null>} A promise that resolves to the stream data or null if not found.
 */
export async function getStreamLinks({ type, id, season, episode }) {
  const cacheKey = generateCacheKey({ type, id, season, episode });

  // 1. Check cache first (Fast Path)
  const cachedData = cache.get(cacheKey);
  if (cachedData) {
    return cachedData;
  }

  logger.warn(`[Orchestrator] No cache found for "${cacheKey}". Starting scrape process...`);

  // 2. Iterate through providers defined in the config (Slow Path)
  for (const providerName of config.providers) {
    const provider = providers[providerName];
    if (!provider) {
      logger.warn(`[Orchestrator] Provider "${providerName}" is not initialized. Skipping.`);
      continue;
    }

    try {
      logger.info(`[Orchestrator] Attempting to fetch links with provider: ${providerName}`);
      
      // The search query might need to be the TMDB ID or a title. This depends on the provider.
      // Most consumet providers are designed to work well with just the TMDB ID string.
      const searchResults = await provider.search(id);
      if (!searchResults.results || searchResults.results.length === 0) {
        throw new Error(`Content with TMDB ID ${id} not found on ${providerName}`);
      }
      const mediaId = searchResults.results[0].id;
      const mediaInfo = await provider.fetchMediaInfo(mediaId);
      
      let episodeId;
      if (type === 'tv') {
        const foundSeason = mediaInfo.episodes.find(s => s.season == season);
        const foundEpisode = foundSeason?.episodes.find(e => e.number == episode);
        if (!foundEpisode) throw new Error(`Episode S${season}E${episode} not found.`);
        episodeId = foundEpisode.id;
      } else {
        // For movies, the episode data is usually the first (and only) item in the episodes array.
        episodeId = mediaInfo.episodes[0].id;
      }

      const streamData = await provider.fetchEpisodeSources(episodeId, mediaId);
      if (!streamData || streamData.sources.length === 0) {
        throw new Error('Provider returned no streamable sources.');
      }

      logger.success(`[Orchestrator] Successfully fetched links from ${providerName}!`);

      // 3. If successful, cache the result and return it.
      const result = { ...streamData, provider: providerName };
      cache.set(cacheKey, result);
      return result;

    } catch (error) {
      logger.error(`[Orchestrator] Provider ${providerName} failed: ${error.message}`);
      // The loop will automatically continue to the next provider.
    }
  }

  // 4. If all providers fail, return null.
  logger.error(`[Orchestrator] All providers failed for "${cacheKey}". No sources found.`);
  return null;
}
