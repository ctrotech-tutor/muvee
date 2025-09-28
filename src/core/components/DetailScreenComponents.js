/**
 * @file DetailScreenComponents.js
 * This file contains pure, reusable UI component functions for detail screens
 * to keep the main screen files cleaner and more focused on logic.
 */

/**
 * Renders a list of interactive genre tags.
 * @param {Array<object>} genres - An array of genre objects, e.g., [{id: 28, name: "Action"}].
 * @returns {string} The HTML string for the genre tags container.
 */
export function GenreTags(genres) {
  if (!genres || genres.length === 0) {
    return '';
  }

  return `
    <div class="flex flex-wrap gap-2 mt-4">
      ${genres.map(genre => `
        <a href="#/genre/${genre.id}" 
           class="genre-tag bg-ratingBox text-accentText text-xs font-semibold px-3 py-1 rounded-full transition-colors hover:bg-darkAccent hover:text-white">
          ${genre.name}
        </a>
      `).join('')}
    </div>
  `;
}

/**
 * Renders a movie overview with a "Read More" functionality if the text is long.
 * ✅ CHANGED: The function now accepts a unique ID to prevent DOM conflicts.
 * @param {string} overview - The full text of the overview.
 * @param {string} [overviewId='overview'] - A unique identifier for this overview instance.
 * @returns {string} The HTML string for the overview section.
 */
export function ReadMoreOverview(overview, overviewId = 'overview') {
  if (!overview) {
    return '<p class="mt-4 text-text leading-relaxed">No overview available.</p>';
  }

  const maxLength = 150;

  if (overview.length <= maxLength) {
    return `<p class="mt-4 text-text leading-relaxed">${overview}</p>`;
  }

  const visibleText = overview.substring(0, maxLength);
  const hiddenText = overview.substring(maxLength);

  // ✅ CHANGED: All IDs are now prefixed with the unique overviewId.
  return `
    <div class="mt-4 text-text leading-relaxed">
      <p>
        ${visibleText}<span id="overview-ellipsis-${overviewId}">...</span><span id="overview-more-text-${overviewId}" class="hidden">${hiddenText}</span>
      </p>
      <button id="read-more-btn-${overviewId}" class="text-accent font-semibold mt-2 hover:underline">
        Read More
      </button>
    </div>
  `;
}
