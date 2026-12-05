'use strict';

const deviceService = require('./deviceService');
const readingService = require('./readingService');
const eventService = require('./eventService');
const bus = require('../utils/bus');
const { DEFAULT_TARGET_C } = require('../config/constants');

/*
  Use cases of the application. Each function combines the lower-level services,
  so controllers stay thin and the database rules live in one place.
*/

/** The ESP32 sent a reading. Store it and answer with the target set on the dashboard. */
async function ingestReading({ deviceId, temp, hum, fan, target }) {
  const device = await deviceService.markSeen(deviceId, target === null ? DEFAULT_TARGET_C : target);
  await readingService.record({ deviceId, temp, hum, fan, target: device.target });
  return { target: device.target };
}

/** The ESP32 reported an event. Back-date it by the time it waited in the device queue. */
function ingestEvent({ deviceId, type, temp, hum, target, ageSec }) {
  return eventService.record({
    deviceId, type, temp, hum, target,
    createdAt: new Date(Date.now() - ageSec * 1000)
  });
}

/** Everything the dashboard needs to draw the live cards. */
async function getStatus(deviceId) {
  const [device, reading] = await Promise.all([
    deviceService.find(deviceId),
    readingService.latest(deviceId)
  ]);
  const lastSeen = device && device.lastSeen ? device.lastSeen : null;
  return {
    deviceId,
    temp: reading ? reading.temp : null,
    hum: reading ? reading.hum : null,
    fan: reading ? reading.fan : false,
    target: device ? device.target : DEFAULT_TARGET_C,
    lastSeen,
    online: deviceService.isOnline(device)
  };
}

/** The user changed the target on the dashboard. Listeners (MQTT) deliver it to the ESP32 at once. */
async function changeTarget(deviceId, target) {
  await deviceService.setTarget(deviceId, target);
  const last = await readingService.latest(deviceId);
  await eventService.record({
    deviceId,
    type: 'TARGET_SET',
    target,
    temp: last ? last.temp : null,
    hum: last ? last.hum : null
  });
  bus.emit('target-changed', { deviceId, target });
  return { target };
}

module.exports = { ingestReading, ingestEvent, getStatus, changeTarget };
