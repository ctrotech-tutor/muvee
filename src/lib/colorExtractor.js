/**
 * @file colorExtractor.js
 * A utility to extract the dominant color from an image URL.
 */

/**
 * Takes an image URL and returns the dominant color as an RGB string.
 * @param {string} imageUrl - The URL of the image to process.
 * @returns {Promise<string|null>} A promise that resolves to the RGB color string (e.g., "120, 80, 95") or null on error.
 */
export function getDominantColor(imageUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    // We need to use a CORS proxy if the image is on a different domain than our app,
    // which it is (tmdb.org). A simple public proxy is used here.
    // NOTE: For production, you would want to host your own CORS proxy.
    const corsProxy = 'https://cors-anywhere.herokuapp.com/';
    img.crossOrigin = 'Anonymous';
    img.src = corsProxy + imageUrl;

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      // Downscale the image for performance. We only need a few pixels to get the color.
      canvas.width = 50;
      canvas.height = 50;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      try {
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const colorCounts = {};
        let maxCount = 0;
        let dominantColor = null;

        // Iterate through pixels (every 4 values in imageData is R,G,B,A)
        for (let i = 0; i < imageData.length; i += 4) {
          // Skip transparent or near-transparent pixels
          if (imageData[i + 3] < 128) continue;

          const r = imageData[i];
          const g = imageData[i + 1];
          const b = imageData[i + 2];
          
          // To reduce the number of distinct colors, we "bucket" them.
          // This groups similar colors together.
          const rgbString = `${Math.round(r / 20) * 20},${Math.round(g / 20) * 20},${Math.round(b / 20) * 20}`;

          colorCounts[rgbString] = (colorCounts[rgbString] || 0) + 1;

          if (colorCounts[rgbString] > maxCount) {
            maxCount = colorCounts[rgbString];
            dominantColor = rgbString;
          }
        }
        resolve(dominantColor);
      } catch (e) {
        console.error("Canvas security error:", e);
        reject(null); // Resolve with null if canvas is tainted
      }
    };

    img.onerror = (err) => {
      console.error("Failed to load image for color extraction:", err);
      reject(null);
    };
  });
}
