/**
 * @file TvCard.js
 * A dedicated card component for displaying TV shows in a poster-style format.
 * It is optimized for use in horizontal carousels and grids.
 */

/**
 * Renders a standard poster-style card for a single TV show.
 * @param {object} tvShow - The normalized TV show object.
 * @returns {string} The HTML string for the TV show card.
 */
export function TvCard(tvShow) {
  // Ensure we have a valid tvShow object with an id.
  if (!tvShow || !tvShow.id) return '';

  // Use the standard poster placeholder if no poster is available.
  const posterUrl = tvShow.posterUrl || '/assets/images/poster-placeholder.svg';

  // The link is hard-coded to the '/tv/' route for clarity.
  return `
    <a href="#/tv/${tvShow.id}" class="tv-card group w-32 md:w-40 flex-shrink-0" data-content-id="${tvShow.id}">
      <div class="relative aspect-[2/3] bg-ratingBox rounded-lg overflow-hidden transform transition-transform duration-300 ease-in-out group-hover:scale-105 shadow-md">
        <img 
          src="${posterUrl}" 
          alt="${tvShow.title}" 
          class="w-full h-full object-cover" 
          loading="lazy"
        >
        
        <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

        <div class="absolute top-2 right-2 bg-primary/80 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1 text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity -translate-y-2 group-hover:translate-y-0">
          <ion-icon name="star" class="text-yellow-400"></ion-icon>
          <span class="text-white">${tvShow.rating}</span>
        </div>
      </div>
      <div class="mt-2">
        <h3 class="text-sm font-bold text-white truncate">${tvShow.title}</h3>
        <p class="text-xs text-accentText">${tvShow.releaseDate ? new Date(tvShow.releaseDate).getFullYear() : ''}</p>
      </div>
    </a>
  `;
}
