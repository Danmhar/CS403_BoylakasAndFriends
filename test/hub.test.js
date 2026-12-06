'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('events');
const { createHub } = require('../src/realtime/hub');

const silent = { warn() {}, log() {}, error() {} };

function fakeSocket(readyState = 1) {
  return { readyState, sent: [], send(message) { this.sent.push(JSON.parse(message)); } };
}

function setup(options = {}) {
  const bus = new EventEmitter();
  const hub = createHub({ bus, logger: silent, ...options });
  return { bus, hub };
}

test('domain events are pushed to connected dashboards with the right message type', () => {
  const { bus, hub } = setup();
  const socket = fakeSocket();
  hub.add(socket);

  bus.emit('reading-received', { deviceId: 'esp32-01', temp: 30.5 });
  bus.emit('event-recorded', { deviceId: 'esp32-01', type: 'FAN_ON' });
  bus.emit('device-status', { deviceId: 'esp32-01', online: false });
  bus.emit('target-changed', { deviceId: 'esp32-01', target: 31 });

  assert.deepEqual(socket.sent, [
    { type: 'reading', data: { deviceId: 'esp32-01', temp: 30.5 } },
    { type: 'event', data: { deviceId: 'esp32-01', type: 'FAN_ON' } },
    { type: 'status', data: { deviceId: 'esp32-01', online: false } },
    { type: 'target', data: { deviceId: 'esp32-01', target: 31 } }
  ]);
});

test('every connected dashboard receives the message', () => {
  const { bus, hub } = setup();
  const a = fakeSocket();
  const b = fakeSocket();
  hub.add(a);
  hub.add(b);
  bus.emit('reading-received', { deviceId: 'esp32-01', temp: 30 });
  assert.equal(a.sent.length, 1);
  assert.equal(b.sent.length, 1);
});

test('sockets that are not open are skipped, removed sockets get nothing', () => {
  const { bus, hub } = setup();
  const closing = fakeSocket(2);
  const removed = fakeSocket();
  hub.add(closing);
  hub.add(removed);
  hub.remove(removed);
  bus.emit('reading-received', { deviceId: 'esp32-01', temp: 30 });
  assert.equal(closing.sent.length, 0);
  assert.equal(removed.sent.length, 0);
  assert.equal(hub.size(), 1);
});

test('the hub refuses clients beyond maxClients', () => {
  const { hub } = setup({ maxClients: 2 });
  assert.equal(hub.add(fakeSocket()), true);
  assert.equal(hub.add(fakeSocket()), true);
  assert.equal(hub.add(fakeSocket()), false);
  assert.equal(hub.size(), 2);
});

test('one failing socket does not stop the others', () => {
  const { bus, hub } = setup();
  const broken = { readyState: 1, send() { throw new Error('boom'); } };
  const healthy = fakeSocket();
  hub.add(broken);
  hub.add(healthy);
  bus.emit('reading-received', { deviceId: 'esp32-01', temp: 30 });
  assert.equal(healthy.sent.length, 1);
});
