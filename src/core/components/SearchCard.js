/**
 * @file SearchCard.js
 * @description A dedicated, information-dense card component specifically for search results.
 * It displays the content type and year, and uses dynamic links.
 */

/**
 * Renders a card for a search result item (movie or TV show).
 *
 * @param {object} content - The normalized content object from the search results.
 * @returns {string} The HTML string for the search result card.
 */
export function SearchCard(content) {
  // The searchContent function in tmdb.js already filters for movies/TV,
  // but we add a guard here for extra safety.
  if (!content || !content.id || !content.media_type) {
    return ''; // Return empty string if content is invalid
  }

  const posterUrl = content.posterUrl || '';
  const title = content.title || 'Untitled';
  const year = content.releaseDate ? content.releaseDate.split('-')[0] : 'N/A';
  
  // Capitalize the media type (e.g., "tv" -> "TV", "movie" -> "Movie")
  const mediaTypeDisplay = content.media_type.charAt(0).toUpperCase() + content.media_type.slice(1);

  return `
    <a href="#/${content.media_type}/${content.id}" class="search-card group block" aria-label="${title}">
      <div class="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-ratingBox shadow-lg">
        
        <!-- Shimmer/Skeleton Layer: Visible while the image is loading -->
        <div class="absolute inset-0 animate-pulse bg-secondary"></div>

        <!-- Image Layer: Fades in smoothly on load -->
        <img 
          src="${posterUrl}" 
          alt="${title}" 
          class="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 ease-in-out group-hover:scale-105 group-hover:duration-300"
          loading="lazy"
          onload="this.style.opacity = 1"
        >
      </div>
      <div class="mt-2">
        <h3 class="truncate text-sm font-bold text-white transition-colors group-hover:text-darkAccent">
          ${title}
        </h3>
        <p class="flex items-center gap-2 text-xs text-accentText">
          <span>${year}</span>
          <span class="text-white/20">•</span>
          <span>${mediaTypeDisplay}</span>
        </p>
      </div>
    </a>
  `;
}
