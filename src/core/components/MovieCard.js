/**
 * @file MovieCard.js
 * A modern, data-rich, and reusable component for displaying a movie.
 * Includes rating, year, and primary genre for a better at-a-glance experience.
 */

/**
 * Creates a visually appealing SVG placeholder for movies without a poster.
 * @returns {string} An SVG string.
 */
function createPlaceholderSVG() {
  return `
    <div class="w-full h-full bg-ratingBox flex items-center justify-center">
      <ion-icon name="film-outline" class="text-5xl text-accentText opacity-50"></ion-icon>
    </div>
  `;
}

/**
 * Renders a single, modern movie card.
 * @param {object} movie - The normalized movie object.
 * @returns {string} The HTML string for the movie card.
 */
export function MovieCard(movie) {
  if (!movie || !movie.id) return ''; // Return empty string if movie data is invalid

  // --- Data Preparation with Fallbacks ---
  const posterContent = movie.posterUrl 
    ? `<img src="${movie.posterUrl}" alt="${movie.title}" class="w-full h-full object-cover">`
    : createPlaceholderSVG();
  
  const releaseYear = movie.releaseDate ? movie.releaseDate.split('-')[0] : 'N/A';
  
  const primaryGenre = movie.genres?.[0]?.name || "Movie";

  return `
    <div class="movie-card flex-shrink-0 w-32 md:w-40 group cursor-pointer" data-movie-id="${movie.id}">
      <div class="relative aspect-[2/3] bg-ratingBox rounded-lg overflow-hidden transform transition-transform duration-300 ease-in-out group-hover:scale-105 shadow-lg">
        ${posterContent}
        
        <!-- [NEW] Rating Badge -->
        <div class="absolute top-2 right-2 bg-primary/80 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1 text-xs font-bold">
          <ion-icon name="star" class="text-yellow-400"></ion-icon>
          <span class="text-white">${movie.rating}</span>
        </div>
      </div>
      
      <!-- [NEW] Richer Info Section -->
      <div class="mt-2">
        <h3 class="text-sm font-bold text-secondaryText truncate group-hover:text-darkAccent transition-colors">
          ${movie.title}
        </h3>
        <div class="flex justify-between items-center text-xs text-text mt-1">
          <span>${releaseYear}</span>
          <span class="bg-ratingBox px-2 py-0.5 rounded-full">${primaryGenre}</span>
        </div>
      </div>
    </div>
  `;
}
