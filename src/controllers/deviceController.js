'use strict';

const HttpError = require('../utils/httpError');
const { validateReading, validateEvent } = require('../validators');
const telemetryService = require('../services/telemetryService');

/** Endpoints called by the ESP32. */

async function postReading(req, res) {
  const { value, error } = validateReading(req.body);
  if (error) throw new HttpError(400, error);
  const { target } = await telemetryService.ingestReading(value);
  res.json({ ok: true, target });
}

async function postEvent(req, res) {
  const { value, error } = validateEvent(req.body);
  if (error) throw new HttpError(400, error);
  await telemetryService.ingestEvent(value);
  res.json({ ok: true });
}

module.exports = { postReading, postEvent };
