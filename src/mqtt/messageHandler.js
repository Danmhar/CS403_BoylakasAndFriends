'use strict';

const { parseTopic } = require('./topics');
const { validateReading, validateEvent } = require('../validators');

function parseJson(text) {
  try {
    const value = JSON.parse(text);
    return value && typeof value === 'object' ? value : null;
  } catch (err) {
    return null;
  }
}

/**
  Turns incoming MQTT messages into application actions.
  The device id always comes from the topic, never from the payload, so one
  device cannot write data for another.
*/
function createMessageHandler({ telemetry, devices, publishTarget, logger = console }) {
  async function onReading(deviceId, text) {
    const body = parseJson(text);
    const { value, error } = validateReading({ ...body, deviceId });
    if (!body || error) {
      logger.warn(`MQTT: ignored invalid reading from ${deviceId}`);
      return;
    }
    const { target } = await telemetry.ingestReading(value);
    // The device reported an old target (for example it missed the retained message): send it again.
    if (value.target !== null && Math.abs(value.target - target) > 0.01) {
      publishTarget(deviceId, target);
    }
  }

  async function onEvent(deviceId, text) {
    const body = parseJson(text);
    const { value, error } = validateEvent({ ...body, deviceId });
    if (!body || error) {
      logger.warn(`MQTT: ignored invalid event from ${deviceId}`);
      return;
    }
    await telemetry.ingestEvent(value);
  }

  async function onStatus(deviceId, text) {
    const status = text.trim().toLowerCase();
    if (status !== 'online' && status !== 'offline') return;
    await devices.setOnline(deviceId, status === 'online');
    if (status === 'online') {
      const device = await devices.find(deviceId);       // a device that just connected gets the current target
      if (device) publishTarget(deviceId, device.target);
    }
  }

  return async function handle(topic, payload) {
    const parsed = parseTopic(topic);
    if (!parsed) return;
    const text = Buffer.isBuffer(payload) ? payload.toString('utf8') : String(payload);
    if (parsed.kind === 'reading') return onReading(parsed.deviceId, text);
    if (parsed.kind === 'event') return onEvent(parsed.deviceId, text);
    if (parsed.kind === 'status') return onStatus(parsed.deviceId, text);
    return undefined;                                     // 'target' is outbound only
  };
}

module.exports = { createMessageHandler };
