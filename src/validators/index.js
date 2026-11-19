'use strict';

const {
  DEFAULT_DEVICE_ID, EVENT_TYPES, TARGET_MIN_C, TARGET_MAX_C, MAX_EVENT_AGE_SEC
} = require('../config/constants');

/*
  Every validate* function returns either { value } or { error }.
  They never throw and never touch the database, so they are easy to unit test.
*/

const isFiniteNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isDeviceId = (v) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v);
const optionalNumber = (v) => (isFiniteNumber(v) ? v : null);

function deviceIdOrDefault(raw) {
  return isDeviceId(raw) ? raw : DEFAULT_DEVICE_ID;
}

function parseLimit(raw, fallback, max) {
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(n, 1), max);
}

function validateReading(body) {
  const b = body || {};
  if (!isDeviceId(b.deviceId) || !isFiniteNumber(b.temp) || !isFiniteNumber(b.hum) || typeof b.fan !== 'boolean') {
    return { error: 'expected {deviceId, temp, hum, fan}' };
  }
  return {
    value: {
      deviceId: b.deviceId,
      temp: b.temp,
      hum: b.hum,
      fan: b.fan,
      target: isFiniteNumber(b.target) ? b.target : null
    }
  };
}

function validateEvent(body) {
  const b = body || {};
  if (!isDeviceId(b.deviceId) || !EVENT_TYPES.includes(b.type)) {
    return { error: 'invalid deviceId or type' };
  }
  const ageSec = isFiniteNumber(b.ageSec) ? Math.min(Math.max(b.ageSec, 0), MAX_EVENT_AGE_SEC) : 0;
  return {
    value: {
      deviceId: b.deviceId,
      type: b.type,
      temp: optionalNumber(b.temp),
      hum: optionalNumber(b.hum),
      target: optionalNumber(b.target),
      ageSec
    }
  };
}

function validateTargetChange(body) {
  const b = body || {};
  if (!isFiniteNumber(b.target) || b.target < TARGET_MIN_C || b.target > TARGET_MAX_C) {
    return { error: `target must be between ${TARGET_MIN_C} and ${TARGET_MAX_C}` };
  }
  return {
    value: {
      deviceId: deviceIdOrDefault(b.deviceId),
      target: Math.round(b.target * 2) / 2      // the dashboard works in 0.5 degree steps
    }
  };
}

module.exports = {
  isFiniteNumber, isDeviceId, deviceIdOrDefault, parseLimit,
  validateReading, validateEvent, validateTargetChange
};
