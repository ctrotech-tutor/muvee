/**
 * @file NotFoundScreen.js
 * @description A modern, responsive, and visually engaging 404 Not Found screen.
 * It aligns with the application's brand identity using the custom color palette
 * and provides a clear call-to-action to guide the user.
 */

function render() {
  return `
    <div class="w-full h-full flex items-center justify-center bg-primary text-center p-4 sm:p-8">
      <div class="flex flex-col items-center">
        
        <!-- Large, stylized 404 number using an accent color -->
        <h1 class="text-7xl sm:text-9xl font-black text-darkAccent opacity-80 tracking-wider">
          404
        </h1>
        
        <!-- Main heading for the error -->
        <p class="text-2xl sm:text-3xl font-bold text-accentText mt-2">
          Page Not Found
        </p>
        
        <!-- A helpful, user-friendly explanation -->
        <p class="max-w-sm mt-4 text-text text-base">
          Oops! The page you are looking for doesn't exist. It might have been moved, renamed, or is temporarily unavailable.
        </p>
        
        <!-- A clear, actionable button to guide the user back home -->
        <a 
          href="#/home" 
          class="mt-10 bg-darkAccent text-white font-bold py-3 px-8 rounded-full shadow-lg shadow-darkAccent/20
                 hover:bg-opacity-90 hover:shadow-xl hover:shadow-darkAccent/30 
                 transform hover:-translate-y-1 transition-all duration-300 ease-in-out"
        >
          Go to Homepage
        </a>

      </div>
    </div>
  `;
}

export const NotFoundScreen = {
  render,
  // This screen uses the main layout to keep the bottom tab bar visible,
  // making the user feel less "lost".
  layout: 'AppShellLayout'
};
