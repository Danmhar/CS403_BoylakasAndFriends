'use strict';

const path = require('path');
const express = require('express');
const cors = require('cors');
const { MAX_BODY_SIZE } = require('./config/constants');
const { createAuth } = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');
const createApiRouter = require('./routes');

/** Builds the Express app. It does not connect to the database or listen on a port. */
function createApp({ apiKey, dashboardPin }) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: MAX_BODY_SIZE }));
  app.use(express.static(path.join(__dirname, '..', 'public')));
  app.use('/api', createApiRouter(createAuth({ apiKey, dashboardPin })));
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
