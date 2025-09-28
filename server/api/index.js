/**
 * @file index.js
 * @description The main API Gateway for the Muvee Streaming API.
 * This server is responsible for handling incoming HTTP requests, validating them,
 * and delegating the core logic to the orchestrator.
 */

import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import logger from '../logger.js';
import { getStreamLinks } from './orchestrator.js'; // This is now active.
import { initCache } from './cache.js';

// --- SERVER SETUP ---
const app = express();

// --- MIDDLEWARE ---
app.use(cors({ origin: '*' }));
app.use(express.json());

// --- INITIALIZATION ---
initCache();
logger.info('Muvee Streaming API starting up...');

// --- API ROUTES ---
const apiRouter = express.Router();

// Health check route
apiRouter.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: `Muvee Streaming API v${config.apiVersion} is running.`,
  });
});

// The primary streaming endpoint
apiRouter.get('/stream', async (req, res) => {
  logger.route(`GET ${req.originalUrl} from ${req.ip}`);
  const { type, id, season, episode } = req.query;

  // --- Input Validation ---
  if (!type || !id) {
    logger.warn(`Bad Request: Missing 'type' or 'id'.`);
    return res.status(400).json({ error: 'Missing required query parameters: type, id' });
  }
  if (type === 'tv' && (!season || !episode)) {
    logger.warn(`Bad Request: TV show request missing 'season' or 'episode'.`);
    return res.status(400).json({ error: 'TV show requests require season and episode parameters.' });
  }

  try {
    // --- Delegate to Orchestrator ---
    const streamData = await getStreamLinks({ type, id, season, episode });

    // --- Handle Response ---
    if (streamData && streamData.sources && streamData.sources.length > 0) {
      logger.success(`Successfully found sources for ${type}/${id}. Provider: ${streamData.provider}`);
      res.status(200).json(streamData);
    } else {
      logger.error(`Not Found: No streamable sources were found for ${type}/${id} after trying all providers.`);
      res.status(404).json({ error: 'No streamable sources could be found for the requested content.' });
    }
  } catch (error) {
    logger.error(`[FATAL] Unhandled error in /stream endpoint for ${type}/${id}: ${error.message}`);
    res.status(500).json({ error: 'The server encountered an unexpected internal error.' });
  }
});

// Mount the versioned API router
app.use(`/api/${config.apiVersion}`, apiRouter);

// --- START SERVER ---
app.listen(config.port, () => {
  logger.info(`API Server listening on http://localhost:${config.port}`);
});
