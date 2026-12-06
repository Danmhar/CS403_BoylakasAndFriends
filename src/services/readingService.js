'use strict';

const Reading = require('../models/Reading');
const bus = require('../utils/bus');

async function record({ deviceId, temp, hum, fan, target }) {
  const saved = await Reading.create({ deviceId, temp, hum, fan, target });
  bus.emit('reading-received', { deviceId, temp, hum, fan, target, createdAt: saved.createdAt || new Date() });
  return saved;
}

function latest(deviceId) {
  return Reading.findOne({ deviceId }).sort({ createdAt: -1 }).lean();
}

/** Most recent readings, returned oldest first so they can be charted directly. */
async function history(deviceId, limit) {
  const rows = await Reading.find({ deviceId }).sort({ createdAt: -1 }).limit(limit).lean();
  return rows.reverse().map(({ temp, hum, fan, target, createdAt }) => ({ temp, hum, fan, target, createdAt }));
}

module.exports = { record, latest, history };
