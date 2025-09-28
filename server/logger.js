/**
 * @file logger.js
 * A simple, color-coded logger utility for our Node.js server using the 'chalk' library.
 * This makes console output much easier to read and debug.
 */

import chalk from 'chalk';

const getTimestamp = () => new Date().toLocaleTimeString();

const logger = {
  /**
   * Logs an informational message. (e.g., server startup)
   * @param {string} message The message to log.
   */
  info: (message) => {
    console.log(chalk.blue(`[INFO] [${getTimestamp()}] ${message}`));
  },

  /**
   * Logs a success message. (e.g., client connection, successful build)
   * @param {string} message The message to log.
   */
  success: (message) => {
    console.log(chalk.green(`[SUCCESS] [${getTimestamp()}] ${message}`));
  },

  /**
   * Logs a warning message. (e.g., file not found but handled)
   * @param {string} message The message to log.
   */
  warn: (message) => {
    console.log(chalk.yellow(`[WARN] [${getTimestamp()}] ${message}`));
  },

  /**
   * Logs an error message. (e.g., server crash, critical failure)
   * @param {string} message The message to log.
   */
  error: (message) => {
    console.error(chalk.red.bold(`[ERROR] [${getTimestamp()}] ${message}`));
  },

  /**
   * Logs an HTTP request message. (e.g., file serving)
   * @param {string} message The message to log.
   */
  route: (message) => {
    console.log(chalk.gray(`[ROUTE] [${getTimestamp()}] ${message}`));
  }
};

export default logger;
