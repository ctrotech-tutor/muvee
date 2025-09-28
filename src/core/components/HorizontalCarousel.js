// In HorizontalCarousel.js

import { MovieCard } from './MovieCard.js';
import { TvCard } from './TvCard.js'; // ✅ ADD THE NEW IMPORT

export function HorizontalCarousel(title, contentList, contentType = 'movie') {
  if (!contentList || contentList.length === 0) {
    return '';
  }

  // ✅ CHOOSE THE CORRECT CARD BASED ON CONTENT TYPE
  const cardComponent = contentType === 'tv' ? TvCard : MovieCard;

  return `
    <section class="similar-content-section">
      <h2 class="text-xl font-bold text-white mb-4 px-4">${title}</h2>
      <div class="flex space-x-4 overflow-x-auto pb-4 scrollbar-hide px-4">
        ${contentList.map(cardComponent).join('')}
      </div>
    </section>
  `;
}
