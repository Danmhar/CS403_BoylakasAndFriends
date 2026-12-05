'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { topicFor, subscriptionTopics, parseTopic } = require('../src/mqtt/topics');

test('topicFor builds thermostat/<device>/<kind>', () => {
  assert.equal(topicFor('esp32-01', 'target'), 'thermostat/esp32-01/target');
});

test('the backend subscribes to the three inbound kinds for every device', () => {
  assert.deepEqual(subscriptionTopics(), [
    'thermostat/+/reading',
    'thermostat/+/event',
    'thermostat/+/status'
  ]);
});

test('parseTopic accepts valid topics', () => {
  assert.deepEqual(parseTopic('thermostat/esp32-01/reading'), { deviceId: 'esp32-01', kind: 'reading' });
  assert.deepEqual(parseTopic('thermostat/kitchen_2/status'), { deviceId: 'kitchen_2', kind: 'status' });
});

test('parseTopic rejects anything else', () => {
  [
    'other/esp32-01/reading',
    'thermostat/esp32-01',
    'thermostat/esp32-01/reading/extra',
    'thermostat/esp32-01/unknown',
    'thermostat/bad id/reading',
    'thermostat/+/reading',
    ''
  ].forEach((topic) => assert.equal(parseTopic(topic), null, topic));
});
