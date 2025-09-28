/**
 * @file store.js
 * This file contains the central state management store for the Muvee application.
 * It uses a simple, action-based Observer pattern to ensure state mutations are
 * centralized and predictable.
 */

// 1. The initial state of our application.
const state = {
  /**
   * The currently authenticated user object from Firebase, or null if logged out.
   * @type {object|null}
   */
  currentUser: null,

  /**
   * A boolean flag indicating if the authentication state has been checked.
   * This prevents UI flashes on page load.
   * @type {boolean}
   */
  authReady: false,
};

// 2. A list to hold all our subscriber functions.
const listeners = [];

// 3. Define actions that are the ONLY way to modify the state.
const actions = {
  /**
   * Sets the current user and marks authentication as ready.
   * This is typically called once on app load by the onAuthStateChanged observer.
   * @param {object|null} user - The user object from Firebase, or null.
   */
  setUser(user) {
    // This action sets both the user and marks auth as ready.
    store.setState({
      currentUser: user,
      authReady: true,
    });
  },

  /**
   * Clears the current user from the state on logout.
   */
  clearUser() {
    store.setState({
      currentUser: null,
    });
  },

  // We can add more actions here for other parts of the state later.
  // Example:
  // setTrendingMovies(movies) {
  //   store.setState({ trendingMovies: movies });
  // }
};

// 4. The core store object that our application will interact with.
export const store = {
  /**
   * A private method to update the state. It should only be called by actions within this file.
   * @param {object} newState - An object containing the new state values.
   */
  setState(newState) {
    // Merge the new state into the old state.
    Object.assign(state, newState);
    console.log("📦 State updated:", state);
    // Notify all listeners about the change.
    this.notify();
  },

  /**
   * A function that allows components to listen for state changes.
   * @param {function} listener - A callback function that will be called whenever the state changes.
   * @returns {function} An unsubscribe function to remove the listener.
   */
  subscribe(listener) {
    listeners.push(listener);
    // Return a function that allows the component to unsubscribe, preventing memory leaks.
    return () => {
      const index = listeners.indexOf(listener);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    };
  },

  /**
   * A function to get a snapshot of the current state.
   * @returns {object} The current state object.
   */
  getState() {
    return { ...state }; // Return a copy to prevent direct mutation.
  },

  /**
   * A private helper function to notify all subscribed listeners.
   */
  notify() {
    for (const listener of listeners) {
      listener(this.getState());
    }
  },

  // 5. Expose all the defined actions so they can be called from other files.
  ...actions,
};

