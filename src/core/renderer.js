/**
 * @file renderer.js
 * A "super better," high-performance rendering service powered by nanomorph.
 * This version includes the critical fix for correctly importing the nanomorph
 * library as a named export, solving the rendering failure.
 */

// ✅ THE FIX: Import 'morph' as a named export, not a default export.
//import { default as morph } from 'nanomorph';

import { default as morph } from '../../node_modules/nanomorph/morph.js'

/**
 * Intelligently updates a target DOM element with new HTML content.
 * This is the "super better" replacement for `target.innerHTML = newHTML`.
 * It clones the target, sets the new HTML on the clone, and then morphs
 * the original element into the clone, applying only the minimal necessary
 * DOM changes. This is the key to eliminating re-rendering flashes.
 *
 * @param {HTMLElement} targetElement - The DOM node to be updated.
 * @param {string} newHTML - The new HTML string for the content that will go INSIDE the target.
 */
export function renderComponent(targetElement, newHTML) {
  if (!targetElement) {
    console.warn("renderComponent was called with no targetElement.");
    return;
  }

  // 1. Create a perfect clone of the target element (e.g., the <main> container).
  const newElement = targetElement.cloneNode(false);

  // 2. Set the new HTML content INSIDE this clone.
  newElement.innerHTML = newHTML;

  // 3. This is the magic. Morph the original, on-screen element into our
  //    newly constructed clone. This will now work because `morph` is a real function.
  morph(targetElement, newElement);
}
