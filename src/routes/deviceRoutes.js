'use strict';

const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const controller = require('../controllers/deviceController');

/** ESP32 -> backend (needs the API key). */
function createDeviceRoutes({ requireDevice }) {
  const router = express.Router();
  router.post('/readings', requireDevice, asyncHandler(controller.postReading));
  router.post('/events', requireDevice, asyncHandler(controller.postEvent));
  return router;
}

module.exports = createDeviceRoutes;
