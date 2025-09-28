/**
 * @file db.js
 * This service module handles all interactions with user data in Firestore.
 * It provides a secure, abstracted, and content-aware API for managing watchlists,
 * now with proper timestamping for sorting.
 */

import {
  db,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  collection,
  getDocs,
  serverTimestamp // Import serverTimestamp for reliable date handling
} from './firebase.js';

// --- Generic Watchlist Management ---

/**
 * Returns the correct Firestore collection name based on content type.
 * This is a private helper function.
 * @param {string} contentType - 'movie' or 'tv'.
 * @returns {string} The name of the Firestore subcollection.
 */
function _getCollectionName(contentType) {
  if (contentType === 'movie') return 'movie_watchlist';
  if (contentType === 'tv') return 'tv_watchlist';
  throw new Error(`Invalid content type for watchlist: ${contentType}`);
}

/**
 * Adds a piece of content (movie or TV show) to the user's corresponding watchlist.
 * It now includes a 'dateAdded' timestamp for proper sorting.
 * @param {string} userId - The UID of the authenticated user.
 * @param {object} content - The normalized content object to add.
 * @param {string} contentType - The type of content ('movie' or 'tv').
 * @returns {Promise<void>}
 */
export async function addToWatchlist(userId, content, contentType) {
  if (!userId || !content || !content.id || !contentType) {
    throw new Error("User ID, content object with ID, and contentType are required.");
  }
  const collectionName = _getCollectionName(contentType);
  const contentRef = doc(db, 'users', userId, collectionName, String(content.id));

  // THE FIX: Create a new object that includes the original content
  // AND the server-generated timestamp. This is crucial for sorting.
  const dataToSave = {
    ...content,
    dateAdded: serverTimestamp()
  };

  await setDoc(contentRef, dataToSave);
  console.log(`✅ Firestore: Added "${content.title}" to ${collectionName} for user ${userId}.`);
}

/**
 * Removes a piece of content from the user's watchlist.
 * @param {string} userId - The UID of the authenticated user.
 * @param {number} contentId - The ID of the content to remove.
 * @param {string} contentType - The type of content ('movie' or 'tv').
 * @returns {Promise<void>}
 */
export async function removeFromWatchlist(userId, contentId, contentType) {
  if (!userId || !contentId || !contentType) {
    throw new Error("User ID, content ID, and contentType are required.");
  }
  const collectionName = _getCollectionName(contentType);
  const contentRef = doc(db, 'users', userId, collectionName, String(contentId));
  await deleteDoc(contentRef);
  console.log(`✅ Firestore: Removed content ${contentId} from ${collectionName} for user ${userId}.`);
}

/**
 * Checks if a specific piece of content is in the user's watchlist.
 * @param {string} userId - The UID of the authenticated user.
 * @param {number} contentId - The ID of the content to check.
 * @param {string} contentType - The type of content ('movie' or 'tv').
 * @returns {Promise<boolean>} True if the content is in the watchlist, false otherwise.
 */
export async function isInWatchlist(userId, contentId, contentType) {
  if (!userId || !contentId || !contentType) return false;
  const collectionName = _getCollectionName(contentType);
  const contentRef = doc(db, 'users', userId, collectionName, String(contentId));
  const docSnap = await getDoc(contentRef);
  return docSnap.exists();
}

/**
 * Retrieves the user's entire watchlist for a specific content type.
 * @param {string} userId - The UID of the authenticated user.
 * @param {string} contentType - The type of content ('movie' or 'tv').
 * @returns {Promise<Array<object>>} An array of content objects.
 */
export async function getWatchlist(userId, contentType) {
  if (!userId || !contentType) throw new Error("User ID and contentType are required.");
  const collectionName = _getCollectionName(contentType);
  const watchlistCol = collection(db, 'users', userId, collectionName);
  const watchlistSnapshot = await getDocs(watchlistCol);
  const content = watchlistSnapshot.docs.map(doc => doc.data());
  console.log(`✅ Firestore: Fetched ${content.length} items from ${collectionName} for user ${userId}.`);
  return content;
}
