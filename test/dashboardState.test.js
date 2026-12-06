'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'state.js')).href);

test('applyReading updates the cards and marks the device online', async () => {
  const s = await load();
  const next = s.applyReading(s.emptyStatus('esp32-01'), {
    deviceId: 'esp32-01', temp: 30.5, hum: 65, fan: true, target: 30, createdAt: '2026-11-26T10:00:00.000Z'
  });
  assert.equal(next.temp, 30.5);
  assert.equal(next.fan, true);
  assert.equal(next.online, true);
  assert.equal(next.lastSeen, '2026-11-26T10:00:00.000Z');
});

test('applyStatus and applyTarget change only their own field', async () => {
  const s = await load();
  const base = { ...s.emptyStatus('esp32-01'), temp: 30, online: true, target: 30 };
  assert.deepEqual(s.applyStatus(base, { online: false }), { ...base, online: false });
  assert.deepEqual(s.applyTarget(base, { target: 32 }), { ...base, target: 32 });
  assert.equal(base.online, true);                      // the original is not modified
});

test('appendLimited keeps the newest rows, oldest first', async () => {
  const s = await load();
  assert.deepEqual(s.appendLimited([1, 2, 3], 4, 3), [2, 3, 4]);
  assert.deepEqual(s.appendLimited([1], 2, 3), [1, 2]);
});

test('prependLimited keeps the newest events, newest first', async () => {
  const s = await load();
  assert.deepEqual(s.prependLimited(['b', 'c', 'd'], 'a', 3), ['a', 'b', 'c']);
});

test('parseMessage accepts our messages and rejects everything else', async () => {
  const s = await load();
  assert.deepEqual(s.parseMessage('{"type":"reading","data":{"deviceId":"x"}}'), { type: 'reading', data: { deviceId: 'x' } });
  ['garbage', 'null', '{"type":"reading"}', '{"data":{}}', '{"type":5,"data":{}}', '[]'].forEach((text) => {
    assert.equal(s.parseMessage(text), null, text);
  });
});

test('isForDevice filters by device id', async () => {
  const s = await load();
  assert.equal(s.isForDevice({ data: { deviceId: 'esp32-01' } }, 'esp32-01'), true);
  assert.equal(s.isForDevice({ data: { deviceId: 'other' } }, 'esp32-01'), false);
});

test('reconnect delay grows and is capped at 30 seconds', async () => {
  const s = await load();
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 20].map(s.nextReconnectDelay), [1000, 2000, 4000, 8000, 16000, 30000, 30000, 30000]);
});
