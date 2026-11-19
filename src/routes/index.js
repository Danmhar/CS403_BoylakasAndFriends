'use strict';

const express = require('express');
const createDeviceRoutes = require('./deviceRoutes');
const createDashboardRoutes = require('./dashboardRoutes');

function createApiRouter(auth) {
  const router = express.Router();
  router.get('/health', (req, res) => res.json({ ok: true }));
  router.use(createDeviceRoutes(auth));
  router.use(createDashboardRoutes(auth));
  router.use((req, res) => res.status(404).json({ error: 'not found' }));
  return router;
}

module.exports = createApiRouter;
