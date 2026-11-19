'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  deviceIdOrDefault, parseLimit, validateReading, validateEvent, validateTargetChange
} = require('../src/validators');

test('validateReading accepts a complete reading', () => {
  const { value, error } = validateReading({ deviceId: 'esp32-01', temp: 30.5, hum: 65, fan: false, target: 28 });
  assert.equal(error, undefined);
  assert.deepEqual(value, { deviceId: 'esp32-01', temp: 30.5, hum: 65, fan: false, target: 28 });
});

test('validateReading treats a missing target as null', () => {
  const { value } = validateReading({ deviceId: 'esp32-01', temp: 30, hum: 60, fan: true });
  assert.equal(value.target, null);
});

test('validateReading rejects bad input', () => {
  const bad = [
    null,
    {},
    { deviceId: 'esp32-01', temp: '30', hum: 60, fan: true },
    { deviceId: 'esp32-01', temp: NaN, hum: 60, fan: true },
    { deviceId: 'esp32-01', temp: 30, hum: 60, fan: 'yes' },
    { deviceId: 'bad id!', temp: 30, hum: 60, fan: true }
  ];
  bad.forEach((body) => assert.ok(validateReading(body).error, JSON.stringify(body)));
});

test('validateEvent accepts known types and clamps the age', () => {
  const { value } = validateEvent({ deviceId: 'esp32-01', type: 'FAN_ON', temp: 31, ageSec: 999999 });
  assert.equal(value.type, 'FAN_ON');
  assert.equal(value.ageSec, 86400);
  assert.equal(value.hum, null);
});

test('validateEvent rejects unknown types', () => {
  assert.ok(validateEvent({ deviceId: 'esp32-01', type: 'EXPLODE' }).error);
  assert.ok(validateEvent({ type: 'FAN_ON' }).error);
});

test('validateTargetChange rounds to 0.5 and enforces the range', () => {
  assert.equal(validateTargetChange({ target: 31.2 }).value.target, 31);
  assert.equal(validateTargetChange({ target: 31.3 }).value.target, 31.5);
  assert.equal(validateTargetChange({ target: 31 }).value.deviceId, 'esp32-01');
  assert.ok(validateTargetChange({ target: 9.9 }).error);
  assert.ok(validateTargetChange({ target: 40.5 }).error);
  assert.ok(validateTargetChange({ target: '30' }).error);
  assert.ok(validateTargetChange(undefined).error);
});

test('parseLimit falls back and clamps', () => {
  assert.equal(parseLimit(undefined, 50, 500), 50);
  assert.equal(parseLimit('abc', 50, 500), 50);
  assert.equal(parseLimit('0', 50, 500), 1);
  assert.equal(parseLimit('9999', 50, 500), 500);
  assert.equal(parseLimit('25', 50, 500), 25);
});

test('deviceIdOrDefault', () => {
  assert.equal(deviceIdOrDefault('kitchen-1'), 'kitchen-1');
  assert.equal(deviceIdOrDefault('../etc/passwd'), 'esp32-01');
  assert.equal(deviceIdOrDefault(undefined), 'esp32-01');
});
