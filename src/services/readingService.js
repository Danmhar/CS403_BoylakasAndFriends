'use strict';

const Reading = require('../models/Reading');

function record({ deviceId, temp, hum, fan, target }) {
  return Reading.create({ deviceId, temp, hum, fan, target });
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
