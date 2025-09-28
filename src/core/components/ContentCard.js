/**
 * @file ContentCard.js
 * A generic, reusable, and high-performance card component for displaying any
 * type of content (movies, TV shows, etc.) in a standard poster-style format.
 * This is the single source of truth for this card style in the app.
 */

/**
 * Renders a standard poster-style card for a piece of content.
 *
 * @param {object} content - The normalized content object. It must have at least
 *   `id`, `title`, `posterUrl`, `rating`, and `releaseDate`.
 * @param {string} [contentType='movie'] - The type of content ('movie' or 'tv') which
 *   is used to construct the correct navigation link.
 * @returns {string} The HTML string for the content card.
 */
export function ContentCard(content, contentType = 'movie') {
  // Gracefully handle cases where the content is invalid.
  if (!content || !content.id) {
    // Return a skeleton card or an empty string to avoid breaking the layout.
    return `
      <div class="w-32 md:w-40 flex-shrink-0">
        <div class="aspect-[2/3] bg-ratingBox rounded-lg animate-pulse"></div>
      </div>
    `;
  }

  // Use the standard poster placeholder if no poster URL is provided.
  const posterUrl = content.posterUrl || '/assets/images/poster-placeholder.svg';

  // The entire card is a single anchor tag for better accessibility and UX.
  // The link is dynamically generated based on the contentType.
  return `
    <a href="#/${contentType}/${content.id}" class="content-card group w-32 md:w-40 flex-shrink-0" data-content-id="${content.id}">
      <div class="relative aspect-[2/3] bg-ratingBox rounded-lg overflow-hidden transform transition-transform duration-300 ease-in-out group-hover:scale-105 shadow-md">
        <img 
          src="${posterUrl}" 
          alt="${content.title}" 
          class="w-full h-full object-cover" 
          loading="lazy"
        >
        
        <!-- Subtle hover effects for a premium feel -->
        <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

        <div class="absolute top-2 right-2 bg-primary/80 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1 text-xs font-bold opacity-0 group-hover:opacity-100 transition-all duration-300 -translate-y-2 group-hover:translate-y-0">
          <ion-icon name="star" class="text-yellow-400"></ion-icon>
          <span class="text-white">${content.rating}</span>
        </div>
      </div>
      <div class="mt-2">
        <h3 class="text-sm font-bold text-white truncate group-hover:text-darkAccent transition-colors duration-200">
          ${content.title}
        </h3>
        <p class="text-xs text-accentText">
          ${content.releaseDate ? new Date(content.releaseDate).getFullYear() : ''}
        </p>
      </div>
    </a>
  `;
}
