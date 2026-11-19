'use strict';

const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const controller = require('../controllers/dashboardController');

/** Dashboard -> backend. Reading is public; changing the target needs the PIN. */
function createDashboardRoutes({ requirePin }) {
  const router = express.Router();
  router.get('/latest', asyncHandler(controller.getLatest));
  router.get('/readings', asyncHandler(controller.getReadings));
  router.get('/events', asyncHandler(controller.getEvents));
  router.get('/events.csv', asyncHandler(controller.getEventsCsv));
  router.put('/target', requirePin, asyncHandler(controller.putTarget));
  return router;
}

module.exports = createDashboardRoutes;
