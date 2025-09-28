/**
 * @file CastCarousel.js
 * A dedicated, high-performance horizontal carousel for displaying cast members.
 * It uses native scrolling for a smooth, lag-free experience and links each
 * person to their own details page.
 */

/**
 * Renders a single, clickable card for a cast member.
 * @param {object} person - The cast member object from the API (must include id, name, character, profile_path).
 * @returns {string} The HTML string for the person card.
 */
function PersonCard(person) {
  // Use the person placeholder image we created earlier if no profile picture is available.
  const placeholder = '/assets/images/person-placeholder.svg';
  const profileUrl = person.profile_path
    ? `https://image.tmdb.org/t/p/w185${person.profile_path}`
    : placeholder;

  return `
    <div class="person-card text-center flex-shrink-0 w-28" data-person-id="${person.id}">
      
      <a href="#/person/${person.id}" class="block group">
        <div class="w-24 h-24 mx-auto rounded-full overflow-hidden bg-ratingBox shadow-lg transform transition-transform duration-300 ease-in-out group-hover:scale-110">
          <img 
            src="${profileUrl}" 
            alt="${person.name}" 
            class="w-full h-full object-cover" 
            loading="lazy"
          >
        </div>
        <h4 class="text-sm font-bold text-white mt-3 truncate group-hover:text-darkAccent transition-colors duration-200">
          ${person.name}
        </h4>
        <p class="text-xs text-accentText truncate">
          ${person.character}
        </p>
      </a>
    </div>
  `;
}

/**
 * Renders the entire "Top Billed Cast" carousel section.
 * This is the main exported function.
 * @param {Array<object>} cast - The array of cast members from the API response.
 * @returns {string} The HTML string for the complete section, or an empty string if no cast is provided.
 */
export function CastCarousel(cast) {
  // Gracefully handle cases where the cast array is missing or empty.
  if (!cast || cast.length === 0) {
    return '';
  }

  // For performance and relevance, we only show the top-billed cast members.
  const topCast = cast.slice(0, 15);

  return `
    <section id="cast-carousel-section">
      <h2 class="text-xl font-bold text-white mb-4 px-4">Top Billed Cast</h2>
      <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide px-4">
        ${topCast.map(PersonCard).join('')}
      </div>
    </section>
  `;
}
