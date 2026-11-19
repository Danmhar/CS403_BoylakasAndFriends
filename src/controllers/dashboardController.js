'use strict';

const HttpError = require('../utils/httpError');
const { deviceIdOrDefault, parseLimit, validateTargetChange } = require('../validators');
const telemetryService = require('../services/telemetryService');
const readingService = require('../services/readingService');
const eventService = require('../services/eventService');

/** Endpoints called by the web dashboard. */

async function getLatest(req, res) {
  res.json(await telemetryService.getStatus(deviceIdOrDefault(req.query.deviceId)));
}

async function getReadings(req, res) {
  const limit = parseLimit(req.query.limit, 120, 1000);
  res.json(await readingService.history(deviceIdOrDefault(req.query.deviceId), limit));
}

async function getEvents(req, res) {
  const limit = parseLimit(req.query.limit, 50, 500);
  res.json(await eventService.list(deviceIdOrDefault(req.query.deviceId), limit));
}

async function getEventsCsv(req, res) {
  const csv = await eventService.exportCsv(deviceIdOrDefault(req.query.deviceId));
  res.set({
    'Content-Type': 'text/csv',
    'Content-Disposition': 'attachment; filename="thermostat_events.csv"'
  }).send(csv);
}

async function putTarget(req, res) {
  const { value, error } = validateTargetChange(req.body);
  if (error) throw new HttpError(400, error);
  const result = await telemetryService.changeTarget(value.deviceId, value.target);
  res.json({ ok: true, ...result });
}

module.exports = { getLatest, getReadings, getEvents, getEventsCsv, putTarget };
