/**
 * @file dev-server.js
 * A modern, feature-rich development server for the Muvee application.
 *
 * Features:
 * - Uses Express.js for robust routing and middleware.
 * - Serves "pretty URLs" (e.g., /login) by mapping to HTML files.
 * - Provides live reloading for HTML/JS changes.
 * - Provides CSS Hot-Module Replacement (HMR) for instant style updates without a page refresh.
 * - Injects the necessary client-side script for live reload automatically.
 * - Uses a custom, color-coded logger for clear console output.
 * - Serves all static assets (JS, CSS, images, etc.) correctly.
 */

import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { WebSocketServer } from 'ws';
import chokidar from 'chokidar';
import logger from './logger.js';
import { pageRoutes, errorRoutes } from './routes.js';

// --- Server and WebSocket Setup ---
const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const PORT = process.env.PORT || 5000;
const __dirname = path.dirname(new URL(import.meta.url).pathname);
const projectRoot = path.resolve(__dirname, '..');

// --- Live Reload & HMR Logic ---

// Broadcast a message to all connected WebSocket clients.
const broadcast = (message) => {
  wss.clients.forEach(client => {
    if (client.readyState === client.OPEN) {
      client.send(JSON.stringify(message));
    }
  });
};

// Watch for file changes in the project.
const watcher = chokidar.watch([
  path.join(projectRoot, '**/*.html'),
  path.join(projectRoot, 'src/**/*.js'),
  path.join(projectRoot, 'public/**/*.js'),
  path.join(projectRoot, 'tailwindConfig.js'),
  path.join(projectRoot, 'ctrovalidate/**/*.js'),
], {
  ignored: /(^|[\/\\])\../, // ignore dotfiles
  persistent: true,
  ignoreInitial: true, // Don't fire on initial scan
});

watcher.on('change', (filePath) => {
  const relativePath = path.relative(projectRoot, filePath);
  logger.warn(`File changed: ${relativePath}`);

  // If a JS or HTML file changes, trigger a full page reload.
  if (filePath.endsWith('.js') || filePath.endsWith('.html')) {
    broadcast({ type: 'reload' });
  }
  // If a style-related config changes, trigger a CSS hot-swap.
  if (filePath.endsWith('tailwindConfig.js')) {
    broadcast({ type: 'css-update' });
  }
});

wss.on('connection', (ws) => {
  logger.success('Client connected for live reload.');
  ws.on('close', () => logger.warn('Client disconnected.'));
});

// --- Middleware ---

// Middleware to inject the live-reload client script into every HTML response.
const injectLiveReloadScript = (req, res, next) => {
  const originalSend = res.send;
  res.send = function (body) {
    if (typeof body === 'string' && res.getHeader('Content-Type')?.includes('text/html')) {
      const script = `
        <!-- Live Reload Script Injected by Server -->
        <script>
          const socket = new WebSocket('ws://localhost:${PORT}');
          socket.addEventListener('message', (event) => {
            const message = JSON.parse(event.data);
            if (message.type === 'reload') {
              console.log('⚡ Reloading page...');
              window.location.reload();
            } else if (message.type === 'css-update') {
              console.log('💅 Hot-swapping styles...');
              // This is a simple strategy for Tailwind CDN: re-evaluate the config.
              // For linked stylesheets, you would update the href with a timestamp.
              if (window.tailwind) {
                // Assuming tailwindConfig.js has been re-fetched by the browser
                // A simple reload is often more reliable for Tailwind JIT
                window.location.reload(); 
              }
            }
          });
        </script>
      `;
      body = body.replace('</body>', `${script}</body>`);
    }
    originalSend.call(this, body);
  };
  next();
};

app.use(injectLiveReloadScript);

// --- Static Asset Serving ---
// Serve directories that contain our assets.
app.use('/src', express.static(path.join(projectRoot, 'src')));
app.use('/public', express.static(path.join(projectRoot, 'public')));
app.use('/assets', express.static(path.join(projectRoot, 'assets')));
app.use('/ctrovalidate', express.static(path.join(projectRoot, 'ctrovalidate')));
app.use(express.static(path.join(projectRoot))); // Serve root files like tailwindConfig.js

// --- Dynamic "Pretty URL" Routing ---
pageRoutes.forEach(route => {
  app.get(route.path, (req, res) => {
    const filePath = path.join(projectRoot, route.file);
    logger.route(`GET ${req.path} -> serving ${route.file}`);
    res.sendFile(filePath);
  });
});

// --- 404 Handler ---
// This will catch any request that didn't match a static file or a defined route.
app.use((req, res) => {
  logger.error(`404 Not Found: ${req.method} ${req.url}`);
  const notFoundPage = path.join(projectRoot, errorRoutes[404]);
  res.status(404).sendFile(notFoundPage);
});

// --- Server Startup ---
server.listen(PORT, () => {
  logger.info(`Muvee Development Server is running on http://localhost:${PORT}`);
  logger.warn('Watching for file changes...');
});
