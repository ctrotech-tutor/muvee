/**
 * @file GridCard.js
 * @description [FINAL, REFACTORED] A collection of premium, reusable card components.
 * Features a modern GridCard with an integrated shimmer effect and a redesigned,
 * data-rich ListCard, both inspired by native application UI/UX.
 */

/**
 * Renders a premium, poster-style grid card with an integrated shimmer effect for lazy loading.
 * Details are subtly integrated into the design for a cleaner, more modern look.
 *
 * @param {object} content - The normalized content object (movie or TV show).
 * @param {string} [contentType='movie'] - The type of content ('movie' or 'tv') for navigation.
 * @returns {string} The HTML string for the modern grid card.
 */
export function GridCard(content, contentType = 'movie') {
  if (!content || !content.id) return '';

  const posterUrl = content.posterUrl || '/assets/images/illustrations/poster-placeholder.svg';
  const title = content.title || 'Untitled';
  const rating = content.rating || 'N/A';

  return `
    <a href="#/${contentType}/${content.id}" class="content-card group block" aria-label="${title}">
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
        
        <!-- Subtle Gradient Overlay -->
        <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20"></div>
      
        <!-- Top-Right Badge for Rating: Cleaner and more refined -->
        <div class="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-xs font-bold text-white backdrop-blur-sm">
          <ion-icon name="star" class="text-yellow-400"></ion-icon>
          <span>${rating}</span>
        </div>

        <!-- Bottom Content: Revealed with more padding and cleaner typography -->
        <div class="absolute bottom-0 left-0 right-0 p-3">
          <h3 class="truncate text-sm font-bold text-white transition-colors group-hover:text-darkAccent">
            ${title}
          </h3>
        </div>
      </div>
    </a>
  `;
}


/**
 * Renders a redesigned, data-rich list card with improved typography and layout.
 *
 * @param {object} content - The normalized content object (movie or TV show).
 * @param {string} [contentType='movie'] - The type of content ('movie' or 'tv') for navigation.
 * @returns {string} The HTML string for the modern list card.
 */
export function ListCard(content, contentType = 'movie') {
  if (!content || !content.id) return '';

  const posterUrl = content.posterUrl || '';
  const title = content.title || 'Untitled';
  const rating = content.rating || 'N/A';
  const year = content.releaseDate ? content.releaseDate.split('-')[0] : 'N/A';
  const genres = content.genres?.slice(0, 2).map(g => g.name).join(', ') || 'No genres listed';

  return `
    <a href="#/${contentType}/${content.id}" class="content-card group flex gap-4 rounded-lg bg-ratingBox/50 p-3 transition-colors hover:bg-ratingBox" aria-label="${title}">
      
      <!-- Poster with Integrated Shimmer -->
      <div class="relative h-32 w-24 flex-shrink-0 overflow-hidden rounded-md bg-secondary shadow-md">
        <div class="absolute inset-0 animate-pulse bg-ratingBox"></div>
        <img 
          src="${posterUrl}" 
          alt="${title}" 
          class="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500"
          loading="lazy"
          onload="this.style.opacity = 1"
        >
      </div>

      <!-- Content Area with Improved Hierarchy -->
      <div class="flex flex-grow flex-col justify-center py-1">
        <h3 class="text-base font-bold text-white transition-colors group-hover:text-darkAccent">
          ${title}
        </h3>
        
        <!-- Metadata Row: Cleaner spacing and alignment -->
        <div class="mt-1.5 flex items-center gap-2 text-sm text-accentText">
          <span>${year}</span>
          <span class="text-white/20">•</span>
          <div class="flex items-center gap-1">
            <ion-icon name="star" class="text-yellow-400"></ion-icon>
            <span>${rating}</span>
          </div>
        </div>
        
        <!-- Genres Row: More subtle text color -->
        <p class="mt-2 text-xs text-text line-clamp-2">
          ${genres}
        </p>
      </div>
    </a>
  `;
}
