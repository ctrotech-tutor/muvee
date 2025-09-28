/**
 * @file tmdb.js
 * This service module is the single point of contact for all interactions
 * with The Movie Database (TMDB) API. It is fully cache-aware for all
 * relevant endpoints, providing a fast and offline-capable experience.
 */

// --- Configuration & Imports ---

import { TMDB_API_KEY, TMDB_BASE_URL, TMDB_IMAGE_BASE_URL } from './config.js';
import {
    getCachedMovieList,
    cacheMovieList,
    getCachedMovie,
    cacheMovie,
    cacheItem,
    getCachedItem
} from './dexie.js';
import { getFromMemoryCache, setInMemoryCache } from '../core/cache.js';
import { genreMap } from './genres.js';

// --- Constants ---

const POSTER_PLACEHOLDER = '/assets/illustrations/poster-placeholder.svg';
const PERSON_PLACEHOLDER = '/assets/illustrations/no-image-placeholder.svg';
const VIDEO_CACHE_STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// --- Core Fetching Logic ---

/**
 * Performs a fetch request to the TMDB API and handles errors.
 * @private
 * @param {string} endpoint - The API endpoint (e.g., '/movie/popular').
 * @param {string} [queryParams=''] - Additional query parameters.
 * @returns {Promise<object>} The JSON response from the API.
 */
async function _fetchJSON(endpoint, queryParams = '', options = {}) {
    const url = `${TMDB_BASE_URL}${endpoint}?api_key=${TMDB_API_KEY}${queryParams}`;
    try {
        const response = await fetch(url, { signal: options.signal });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({})); // Gracefully handle non-JSON error bodies
            throw new Error(errorData.status_message || `API Error: ${response.status} ${response.statusText}`);
        }
        return await response.json();
    } catch (error) {
      if (error.name === 'AbortError')
        console.log(`[TMDB Service] Fetch aborted for ${url}`);
        throw error; // Re-throw to be handled by the caller
    }
}

// --- Data Normalization ---

/**
 * Normalizes movie or TV show data into a consistent app-wide format.
 * @private
 * @param {object} item - The raw movie or TV show object from TMDB.
 * @param {string} type - The content type, either 'movie' or 'tv'.
 * @returns {object} The normalized data object.
 */
function _normalizeContentData(item, type = 'movie') {
    const isMovie = type === 'movie';
    const normalized = {
        id: item.id,
        title: item.title || item.name,
        overview: item.overview,
        posterUrl: item.poster_path ? `${TMDB_IMAGE_BASE_URL}w500${item.poster_path}` : POSTER_PLACEHOLDER,
        backdropUrl: item.backdrop_path ? `${TMDB_IMAGE_BASE_URL}w1280${item.backdrop_path}` : null,
        releaseDate: item.release_date || item.first_air_date || null,
        rating: item.vote_average ? item.vote_average.toFixed(1) : "N/A",
        genres: item.genres ?
            item.genres :
            (item.genre_ids || []).map(id => ({ id, name: genreMap[id] || "Unknown" })),
        imdb_id: item.imdb_id || item.external_ids?.imdb_id || null,
        type,
        media_type: type,
    };

    if (isMovie) {
        normalized.runtime = item.runtime || null;
    } else { // TV Show specific properties
        normalized.runtime = item.episode_run_time?.[0] || null;
        normalized.lastAirDate = item.last_air_date || null;
        normalized.numberOfSeasons = item.number_of_seasons;
        normalized.numberOfEpisodes = item.number_of_episodes;
        normalized.status = item.status;
        normalized.seasons = item.seasons || [];
    }

    return normalized;
}

/**
 * Normalizes person data into a consistent format.
 * @private
 * @param {object} person - The raw person object from TMDB.
 * @returns {object} The normalized person object.
 */
function _normalizePersonData(person) {
    return {
        id: person.id,
        name: person.name,
        biography: person.biography,
        birthday: person.birthday,
        deathday: person.deathday,
        placeOfBirth: person.place_of_birth,
        profilePath: person.profile_path ?
            `${TMDB_IMAGE_BASE_URL}h632${person.profile_path}` :
            PERSON_PLACEHOLDER,
    };
}

// --- Generic Fetcher Functions ---

/**
 * A generic, cache-aware function to fetch lists of content (movies or TV shows).
 * @private
 * @param {string} cacheKey - The base key for caching (e.g., 'trending').
 * @param {string} endpoint - The API endpoint to fetch from.
 * @param {string} contentType - 'movie' or 'tv'.
 * @param {object} options - Additional options like page, sortBy, genreId.
 * @returns {Promise<Array<object>>} A list of normalized content objects.
 */
async function _fetchList(cacheKey, endpoint, contentType, { page = 1, sortBy, genreId } = {}, options = {}) {
    const queryParams = new URLSearchParams({ page });
    if (sortBy) queryParams.set('sort_by', sortBy);
    if (genreId) queryParams.set('with_genres', genreId);
    const fullCacheKey = `${contentType}_${cacheKey}_${sortBy || ''}_p${page}`;
    if (page === 1) {
        const cachedData = await getCachedMovieList(fullCacheKey);
        if (cachedData) return cachedData;
    }
    const data = await _fetchJSON(endpoint, `&${queryParams.toString()}`, options);
    const normalizedData = data.results.map(item => _normalizeContentData(item, contentType));
    if (page === 1) cacheMovieList(fullCacheKey, normalizedData);
    return normalizedData;
}

/**
 * A generic, cache-aware function to fetch detailed information for a single item.
 * @private
 * @param {number} contentId - The ID of the movie or TV show.
 * @param {string} contentType - 'movie' or 'tv'.
 * @returns {Promise<object>} A normalized content object.
 */
async function _fetchDetails(contentId, contentType, options = {}) {
    const cachedItem = await getCachedMovie(contentId);
    if (cachedItem && cachedItem.type === contentType) return cachedItem;
    const endpoint = `/${contentType}/${contentId}`;
    const details = await _fetchJSON(endpoint, '&append_to_response=external_ids', options);
    const normalized = _normalizeContentData(details, contentType);
    cacheMovie(normalized);
    return normalized;
}


// --- Public API: Movies ---

export const getTrendingMovies = () => _fetchList('trending', '/trending/movie/week', 'movie');
export const getPopularMovies = (page = 1) => _fetchList('popular', '/movie/popular', 'movie', { page });
export const getTopRatedMovies = (page = 1) => _fetchList('top_rated', '/movie/top_rated', 'movie', { page });
export const getUpcomingMovies = (page = 1) => _fetchList('upcoming', '/movie/upcoming', 'movie', { page });
export const getNowPlayingMovies = (page = 1) => _fetchList('now_playing', '/movie/now_playing', 'movie', { page });
export const getMoviesByGenre = (genreId, page = 1, sortBy = 'popularity.desc') => _fetchList(`genre_${genreId}`, '/discover/movie', 'movie', { genreId, page, sortBy });

export const getMovieDetails = (movieId) => _fetchDetails(movieId, 'movie');

export async function searchMovies(query, page = 1) {
    const encodedQuery = encodeURIComponent(query);
    const data = await _fetchJSON('/search/movie', `&query=${encodedQuery}&page=${page}`);
    return data.results.map(item => _normalizeContentData(item, 'movie'));
}

export async function getSimilarMovies(movieId, page = 1) {
    const data = await _fetchJSON(`/movie/${movieId}/similar`, `&page=${page}`);
    return data.results.map(item => _normalizeContentData(item, 'movie'));
}

export async function getRecommendedMovies(movieId, page = 1) {
    const data = await _fetchJSON(`/movie/${movieId}/recommendations`, `&page=${page}`);
    return data.results.map(item => _normalizeContentData(item, 'movie'));
}

// --- Public API: TV Shows ---

export const getTrendingTvShows = () => _fetchList('trending', '/trending/tv/week', 'tv');
export const getAiringTodayTvShows = (page = 1) => _fetchList('airing_today', '/tv/airing_today', 'tv', { page });
export const getPopularTvShows = (page = 1) => _fetchList('popular', '/tv/popular', 'tv', { page });
export const getTopRatedTvShows = (page = 1) => _fetchList('top_rated', '/tv/top_rated', 'tv', { page });
export const getTvShowsByGenre = (genreId, page = 1, sortBy = 'popularity.desc') => _fetchList(`genre_${genreId}`, '/discover/tv', 'tv', { genreId, page, sortBy });

export const getTvShowDetails = (tvId) => _fetchDetails(tvId, 'tv');

export async function searchTvShows(query, page = 1) {
    const encodedQuery = encodeURIComponent(query);
    const data = await _fetchJSON('/search/tv', `&query=${encodedQuery}&page=${page}`);
    return data.results.map(item => _normalizeContentData(item, 'tv'));
}

export async function getSimilarTvShows(tvId, page = 1) {
    const data = await _fetchJSON(`/tv/${tvId}/similar`, `&page=${page}`);
    return data.results.map(item => _normalizeContentData(item, 'tv'));
}

// --- Public API: People ---

export async function getPersonDetails(personId) {
    const data = await _fetchJSON(`/person/${personId}`);
    return _normalizePersonData(data);
}

export async function getPersonMovieCredits(personId) {
    const data = await _fetchJSON(`/person/${personId}/movie_credits`);
    return data.cast
        .map(item => _normalizeContentData(item, 'movie'))
        .sort((a, b) => new Date(b.releaseDate) - new Date(a.releaseDate));
}

// --- Public API: Shared Resources (Credits, Images, Videos) ---
/**
 * Fetches all trending content (movies, TV, people) for the day.
 * @param {object} [options={}] - Fetch options, including an AbortSignal.
 * @returns {Promise<Array<object>>} A list of normalized content objects.
 */
export async function getTrendingAll(options = {}) {
    const data = await _fetchJSON('/trending/all/day', '', options);
    return data.results
        .map(result => {
            if (result.media_type === 'movie' || result.media_type === 'tv') {
                return _normalizeContentData(result, result.media_type);
            }
            // For now, we ignore trending people in this specific function
            return null;
        })
        .filter(Boolean);
}

export async function getCredits(contentId, contentType) {
    const data = await _fetchJSON(`/${contentType}/${contentId}/credits`);
    const normalizedCast = data.cast.map(member => ({
        ...member,
        profile_path: member.profile_path ?
            `${TMDB_IMAGE_BASE_URL}w185${member.profile_path}` :
            PERSON_PLACEHOLDER
    }));
    return { ...data, cast: normalizedCast };
}

export async function getImages(contentId, contentType) {
    return await _fetchJSON(`/${contentType}/${contentId}/images`);
}

export async function getTvSeasonDetails(tvId, seasonNumber) {
    const data = await _fetchJSON(`/tv/${tvId}/season/${seasonNumber}`);
    return data.episodes; // Typically not worth normalizing episode data unless needed
}

/**
 * Fetches videos for content using a multi-layered caching strategy.
 * @param {number} contentId - The ID of the movie or TV show.
 * @param {string} contentType - 'movie' or 'tv'.
 * @returns {Promise<Array<object>>} An array of video objects.
 */
export async function getVideos(contentId, contentType) {
    if (!contentId || !contentType) {
        throw new Error("Content ID and contentType are required to fetch videos.");
    }

    const CACHE_KEY = `videos_${contentType}_${contentId}`;

    // 1. In-memory "hot" cache
    const memoryData = getFromMemoryCache(CACHE_KEY);
    if (memoryData) {
        console.log(`[TMDB Service] CACHE HIT (Memory): Returning for ${CACHE_KEY}.`);
        return memoryData;
    }

    // 2. IndexedDB "warm" cache
    const dexieCache = await getCachedItem(CACHE_KEY);
    if (dexieCache) {
        const isStale = (Date.now() - dexieCache.timestamp) > VIDEO_CACHE_STALE_AFTER_MS;
        if (!isStale) {
            console.log(`[TMDB Service] CACHE HIT (Dexie): Returning for ${CACHE_KEY}.`);
            setInMemoryCache(CACHE_KEY, dexieCache.data); // Hydrate memory cache
            return dexieCache.data;
        }
        console.log(`[TMDB Service] CACHE STALE (Dexie): Data for ${CACHE_KEY} is old. Fetching fresh.`);
    }

    // 3. Network fetch
    console.log(`[TMDB Service] CACHE MISS: Fetching from network for ${CACHE_KEY}.`);
    const data = await _fetchJSON(`/${contentType}/${contentId}/videos`);
    const videos = data.results || [];

    // Update both caches
    setInMemoryCache(CACHE_KEY, videos);
    cacheItem(CACHE_KEY, videos);

    return videos;
}

/**
 * [NEW & ABORTABLE] Searches for movies and TV shows simultaneously using the /search/multi endpoint.
 * @param {string} query - The search query.
 * @param {object} [options={}] - Fetch options, including an AbortSignal.
 * @returns {Promise<Array<object>>} An array of normalized movie and TV show objects.
 */
export async function searchContent(query, options = {}) {
    const encodedQuery = encodeURIComponent(query);
    const data = await _fetchJSON('/search/multi', `&query=${encodedQuery}`, options);

    return data.results
        .map(result => {
            if (result.media_type === 'movie' || result.media_type === 'tv') {
                return _normalizeContentData(result, result.media_type);
            }
            return null;
        })
        .filter(Boolean); // Removes null entries (e.g., 'person' results)
}