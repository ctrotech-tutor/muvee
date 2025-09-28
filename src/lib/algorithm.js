/**
 * @file algorithm.js
 * This module contains the core logic for personalizing the user experience.
 * It is fully content-aware and architected for reusability and performance,
 * analyzing both movies and TV shows to generate intelligent recommendations.
 */

import { getWatchlist } from './db.js';
import { getMoviesByGenre, getPopularMovies, getTvShowsByGenre } from './tmdb.js';
import { genreMap } from './genres.js';

/**
 * Analyzes a user's watchlist to find their most-watched genre.
 * This is a versatile function that can either fetch the data itself or
 * operate on a pre-fetched, combined watchlist for better performance.
 *
 * @param {string} userId - The ID of the user.
 * @param {Array<object>} [prefetchedWatchlist=null] - Optional. A pre-fetched, combined list of movies and TV shows.
 * @returns {Promise<{id: number, name: string, type: 'movie'|'tv'}|null>}
 *   An object with the dominant genre's ID, name, and the type of content it came from, or null.
 */
export async function findDominantGenreAndType(userId, prefetchedWatchlist = null) {
  let combinedWatchlist = prefetchedWatchlist;

  // If no pre-fetched list is provided, fetch the data from the database.
  // This makes the function independently usable by other parts of the app.
  if (!combinedWatchlist) {
    const [movieWatchlist, tvWatchlist] = await Promise.all([
      getWatchlist(userId, 'movie').catch(() => []),
      getWatchlist(userId, 'tv').catch(() => [])
    ]);
    combinedWatchlist = [...movieWatchlist, ...tvWatchlist];
  }

  if (combinedWatchlist.length === 0) {
    return null;
  }

  const genreCounts = {};
  let maxCount = 0;
  let dominantGenre = null;

  // Analyze genres across the unified watchlist.
  for (const content of combinedWatchlist) {
    // Ensure content and genres exist to prevent errors.
    if (content && content.genres && content.genres.length > 0) {
      for (const genre of content.genres) {
        if (!genreCounts[genre.id]) {
          genreCounts[genre.id] = { count: 0, type: content.type };
        }
        
        genreCounts[genre.id].count++;

        // Update the dominant genre if this one is now the most frequent.
        if (genreCounts[genre.id].count > maxCount) {
          maxCount = genreCounts[genre.id].count;
          dominantGenre = {
            id: genre.id,
            name: genreMap[genre.id] || 'Unknown', // Use genreMap for a consistent name.
            type: content.type // The type of the content that made this genre dominant.
          };
        }
      }
    }
  }

  return dominantGenre;
}

/**
 * Generates a personalized feed of content for a user.
 * This function uses the algorithm to provide smart recommendations.
 * @param {string} userId - The ID of the user.
 * @param {number} page - The page number of the feed to fetch.
 * @returns {Promise<Array<object>>} An array of normalized content objects.
 */
export async function getPersonalizedFeed(userId, page = 1) {
  console.log(`Algorithm: Getting personalized feed for user ${userId}, page ${page}.`);
  
  try {
    // Call the algorithm without a pre-fetched list. It will handle its own data fetching.
    const dominantGenreInfo = await findDominantGenreAndType(userId);

    if (dominantGenreInfo) {
      console.log(`Algorithm: Dominant genre is "${dominantGenreInfo.name}". Recommending content of type "${dominantGenreInfo.type}".`);
      
      // Intelligently recommend TV shows or movies based on the dominant genre's source.
      if (dominantGenreInfo.type === 'tv') {
        return await getTvShowsByGenre(dominantGenreInfo.id, page);
      } else {
        // Default to movies if the type is 'movie' or somehow undefined.
        return await getMoviesByGenre(dominantGenreInfo.id, page);
      }
    } else {
      // Fallback for new users or users with empty watchlists.
      console.log(`Algorithm: No dominant genre found. Falling back to popular movies.`);
      return await getPopularMovies(page);
    }
  } catch (error) {
    console.error("Algorithm: Failed to generate personalized feed. Falling back to popular movies.", error);
    // Ensure the app never breaks by always returning a valid list.
    return getPopularMovies(page);
  }
}
