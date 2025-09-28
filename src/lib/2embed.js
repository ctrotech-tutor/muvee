/**
 * @file 2embed.js
 * A dedicated service for interacting with the 2embed.cc JSON API.
 * This service fetches streaming metadata and extracts
 * the direct video source URL, enabling an ad-free experience in our custom player.
 */

const API_BASE = 'https://api.2embed.cc';
let DEBUG_LOGGED = false; // ensure we only dump the raw response once

/**
 * Fetches the streaming information for a movie or TV show.
 * @param {string} imdbId - The IMDb ID of the content (e.g., 'tt123456').
 * @param {'movie' | 'tv'} type - The type of content.
 * @param {number} [season] - The season number (required for TV).
 * @param {number} [episode] - The episode number (required for TV).
 * @returns {Promise<object>} The JSON response from the 2embed API.
 */
async function _fetchStreamData(imdbId, type, season, episode) {
  if (!imdbId) throw new Error("IMDb ID is required.");

  // Build URL with optional season/episode for TV
  let url = `${API_BASE}/${type}?imdb_id=${imdbId}`;
  if (type === 'tv' && season && episode) {
    url += `&s=${season}&e=${episode}`;
  }

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`2embed API error: ${response.status} ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch 2embed stream data for ${imdbId}:`, error);
    throw error;
  }
}

/**
 * [PUBLIC] Gets the direct, playable stream URL for a movie or TV episode.
 * @param {string} imdbId - The IMDb ID of the content.
 * @param {'movie' | 'tv'} type - The type of content.
 * @param {number} [season] - The season number (required for TV).
 * @param {number} [episode] - The episode number (required for TV).
 * @returns {Promise<string|null>} The direct .m3u8 or .mp4 URL, or null if not found.
 */
export async function getStreamUrl(imdbId, type, season, episode) {
  const data = await _fetchStreamData(imdbId, type, season, episode);

  // Debug: log the raw API response only the first time
  if (!DEBUG_LOGGED) {
    console.log("🔍 [2embed debug] Raw API response:", data);
    DEBUG_LOGGED = true;
  }

  // Check for `sources` array
  if (data?.sources?.length) {
    const best = data.sources.find(s => s.file.endsWith('.m3u8')) || data.sources[0];
    console.log(`2embed: Found stream URL: ${best.file}`);
    return best.file;
  }

  // Check for direct `url` property
  if (data?.url) {
    console.log(`2embed: Found stream URL: ${data.url}`);
    return data.url;
  }

  console.warn("2embed: Could not find a direct stream URL in the API response.", data);
  return null;
}