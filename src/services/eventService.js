'use strict';

const Event = require('../models/Event');
const bus = require('../utils/bus');
const { toCsv } = require('../utils/csv');

async function record({ deviceId, type, temp = null, hum = null, target = null, createdAt = new Date() }) {
  const saved = await Event.create({ deviceId, type, temp, hum, target, createdAt });
  bus.emit('event-recorded', { deviceId, type, temp, hum, target, createdAt });
  return saved;
}

/** Newest events first. */
async function list(deviceId, limit) {
  const rows = await Event.find({ deviceId }).sort({ createdAt: -1 }).limit(limit).lean();
  return rows.map(({ type, temp, hum, target, createdAt }) => ({ type, temp, hum, target, createdAt }));
}

async function exportCsv(deviceId, limit = 5000) {
  const rows = await list(deviceId, limit);
  return toCsv(
    ['time', 'event', 'temp_c', 'humidity', 'target_c'],
    rows.map((e) => [e.createdAt.toISOString(), e.type, e.temp, e.hum, e.target])
  );
}

module.exports = { record, list, exportCsv };
