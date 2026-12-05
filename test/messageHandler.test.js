'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createMessageHandler } = require('../src/mqtt/messageHandler');

const silent = { warn() {}, log() {}, error() {} };

function setup({ storedTarget = 30, device = { target: 31 } } = {}) {
  const calls = [];
  const published = [];
  const telemetry = {
    ingestReading: async (value) => { calls.push(['reading', value]); return { target: storedTarget }; },
    ingestEvent: async (value) => { calls.push(['event', value]); }
  };
  const devices = {
    setOnline: async (id, online) => { calls.push(['online', id, online]); },
    find: async () => device
  };
  const handle = createMessageHandler({
    telemetry, devices, publishTarget: (id, target) => published.push([id, target]), logger: silent
  });
  return { handle, calls, published };
}

const json = (obj) => Buffer.from(JSON.stringify(obj));

test('a valid reading is stored using the device id from the topic', async () => {
  const { handle, calls, published } = setup();
  await handle('thermostat/esp32-01/reading', json({ deviceId: 'someone-else', temp: 30.5, hum: 65, fan: false, target: 30 }));
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'reading');
  assert.equal(calls[0][1].deviceId, 'esp32-01');      // payload deviceId is ignored
  assert.equal(calls[0][1].temp, 30.5);
  assert.deepEqual(published, []);                      // target matches: nothing to resend
});

test('a reading with an outdated target makes the backend resend the target', async () => {
  const { handle, published } = setup({ storedTarget: 31 });
  await handle('thermostat/esp32-01/reading', json({ temp: 30.5, hum: 65, fan: false, target: 30 }));
  assert.deepEqual(published, [['esp32-01', 31]]);
});

test('invalid readings and bad JSON are ignored', async () => {
  const { handle, calls } = setup();
  await handle('thermostat/esp32-01/reading', json({ temp: 'hot', hum: 65, fan: false }));
  await handle('thermostat/esp32-01/reading', Buffer.from('not json'));
  await handle('thermostat/esp32-01/reading', Buffer.from('null'));
  assert.equal(calls.length, 0);
});

test('an event is stored with its age', async () => {
  const { handle, calls } = setup();
  await handle('thermostat/esp32-01/event', json({ type: 'FAN_ON', temp: 31.4, hum: 66, target: 30, ageSec: 12 }));
  assert.equal(calls[0][0], 'event');
  assert.equal(calls[0][1].type, 'FAN_ON');
  assert.equal(calls[0][1].ageSec, 12);
});

test('unknown event types are ignored', async () => {
  const { handle, calls } = setup();
  await handle('thermostat/esp32-01/event', json({ type: 'EXPLODE' }));
  assert.equal(calls.length, 0);
});

test('status online marks the device online and sends it the current target', async () => {
  const { handle, calls, published } = setup({ device: { target: 31.5 } });
  await handle('thermostat/esp32-01/status', Buffer.from('online'));
  assert.deepEqual(calls, [['online', 'esp32-01', true]]);
  assert.deepEqual(published, [['esp32-01', 31.5]]);
});

test('status offline (Last Will) marks the device offline and sends nothing', async () => {
  const { handle, calls, published } = setup();
  await handle('thermostat/esp32-01/status', Buffer.from('offline'));
  assert.deepEqual(calls, [['online', 'esp32-01', false]]);
  assert.deepEqual(published, []);
});

test('online status from an unknown device sends no target', async () => {
  const { handle, published } = setup({ device: null });
  await handle('thermostat/esp32-01/status', Buffer.from('online'));
  assert.deepEqual(published, []);
});

test('topics that are not ours, and the outbound target topic, are ignored', async () => {
  const { handle, calls, published } = setup();
  await handle('other/esp32-01/reading', json({ temp: 30, hum: 60, fan: false }));
  await handle('thermostat/esp32-01/target', json({ target: 30 }));
  await handle('thermostat/esp32-01/status', Buffer.from('maybe'));
  assert.equal(calls.length, 0);
  assert.equal(published.length, 0);
});
