'use strict';

const Device = require('../models/Device');
const bus = require('../utils/bus');
const { ONLINE_WINDOW_MS, DEFAULT_TARGET_C } = require('../config/constants');

/** Creates the device on first contact and records that it was just seen. */
function markSeen(deviceId, initialTarget = DEFAULT_TARGET_C) {
  return Device.findOneAndUpdate(
    { deviceId },
    { $set: { lastSeen: new Date(), online: true }, $setOnInsert: { target: initialTarget } },
    { upsert: true, new: true }
  );
}

function find(deviceId) {
  return Device.findOne({ deviceId }).lean();
}

function setTarget(deviceId, target) {
  return Device.findOneAndUpdate({ deviceId }, { $set: { target } }, { upsert: true });
}

/** Called from the MQTT status topic: "online" on connect, "offline" from the broker's Last Will. */
async function setOnline(deviceId, online) {
  const changes = online ? { online: true, lastSeen: new Date() } : { online: false };
  await Device.findOneAndUpdate({ deviceId }, { $set: changes });
  bus.emit('device-status', { deviceId, online });
}

/** Online means: not reported offline, and a message arrived recently. */
function isOnline(device, now = Date.now()) {
  if (!device || !device.lastSeen || device.online === false) return false;
  return now - new Date(device.lastSeen).getTime() < ONLINE_WINDOW_MS;
}

module.exports = { markSeen, find, setTarget, setOnline, isOnline };
