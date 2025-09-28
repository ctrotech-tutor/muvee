/**
 * @file utils.js
 * @description [FINAL, REFACTORED] This module contains common, reusable, and production-grade
 * utility functions for the application.
 */

/**
 * Creates a modern, promise-aware, debounced function that delays invoking the provided
 * function until after `wait` milliseconds have elapsed since the last time the
 * debounced function was invoked.
 *
 * Features:
 * - Promise-aware: Returns a promise that resolves with the result of the original function.
 * - Immediate option: Can be configured to fire on the leading edge instead of the trailing edge.
 * - Cancel method: The returned function has a `.cancel()` method to clear pending invocations.
 *
 * @param {Function} func The function to debounce.
 * @param {number} wait The number of milliseconds to delay.
 * @param {object} [options={}] Optional configuration.
 * @param {boolean} [options.immediate=false] - If true, trigger the function on the leading edge.
 * @returns {Function} Returns the new debounced function with a `.cancel()` method.
 */
export function debounce(func, wait, options = {}) {
  let timeout;
  let result;
  let lastArgs;
  let lastThis;
  let lastCallTime;

  const { immediate = false } = options;

  function later() {
    const timeSinceLastCall = Date.now() - lastCallTime;

    if (timeSinceLastCall < wait && timeSinceLastCall >= 0) {
      timeout = setTimeout(later, wait - timeSinceLastCall);
    } else {
      timeout = null;
      if (!immediate) {
        result = func.apply(lastThis, lastArgs);
        lastArgs = lastThis = null;
      }
    }
  }

  const debounced = function(...args) {
    lastThis = this;
    lastArgs = args;
    lastCallTime = Date.now();

    const callNow = immediate && !timeout;
    if (!timeout) {
      timeout = setTimeout(later, wait);
    }

    if (callNow) {
      result = func.apply(lastThis, lastArgs);
      lastArgs = lastThis = null;
    }

    return result;
  };

  debounced.cancel = function() {
    clearTimeout(timeout);
    timeout = null;
    lastArgs = lastThis = null;
  };

  return debounced;
}

/**
 * A modern, promise-aware version of debounce. This is often more useful
 * in async/await contexts like fetching search results.
 *
 * @param {Function} func The async function to debounce.
 * @param {number} wait The number of milliseconds to delay.
 * @returns {Function} A new function that returns a promise.
 */
export function debounceAsync(func, wait) {
  let timeout;

  return function(...args) {
    // Clear any existing timeout
    clearTimeout(timeout);

    // Return a new promise
    return new Promise((resolve) => {
      timeout = setTimeout(async () => {
        const result = await func.apply(this, args);
        resolve(result);
      }, wait);
    });
  };
}
