'use strict';

const Device = require('../models/Device');
const { ONLINE_WINDOW_MS, DEFAULT_TARGET_C } = require('../config/constants');

/** Creates the device on first contact and records that it was just seen. */
function markSeen(deviceId, initialTarget = DEFAULT_TARGET_C) {
  return Device.findOneAndUpdate(
    { deviceId },
    { $set: { lastSeen: new Date() }, $setOnInsert: { target: initialTarget } },
    { upsert: true, new: true }
  );
}

function find(deviceId) {
  return Device.findOne({ deviceId }).lean();
}

function setTarget(deviceId, target) {
  return Device.findOneAndUpdate({ deviceId }, { $set: { target } }, { upsert: true });
}

function isOnline(lastSeen, now = Date.now()) {
  return Boolean(lastSeen) && now - new Date(lastSeen).getTime() < ONLINE_WINDOW_MS;
}

module.exports = { markSeen, find, setTarget, isOnline };
