'use strict';

const { MQTT_TOPIC_PREFIX } = require('../config/constants');
const { isDeviceId } = require('../validators');

/*
  Topic layout:  thermostat/<deviceId>/<kind>

    reading  ESP32 -> backend   temperature, humidity, fan state
    event    ESP32 -> backend   FAN_ON, FAN_OFF, TARGET_REACHED, BOOT
    status   ESP32 -> backend   "online" (retained) / "offline" (Last Will)
    target   backend -> ESP32   {"target": 30.5} (retained)
*/

const INBOUND_KINDS = ['reading', 'event', 'status'];
const ALL_KINDS = [...INBOUND_KINDS, 'target'];

const topicFor = (deviceId, kind) => `${MQTT_TOPIC_PREFIX}/${deviceId}/${kind}`;

/** Wildcard topics the backend subscribes to (one level + covers every device). */
const subscriptionTopics = () => INBOUND_KINDS.map((kind) => `${MQTT_TOPIC_PREFIX}/+/${kind}`);

/** Returns { deviceId, kind } for a topic of this application, or null for anything else. */
function parseTopic(topic) {
  const parts = String(topic).split('/');
  if (parts.length !== 3 || parts[0] !== MQTT_TOPIC_PREFIX) return null;
  const [, deviceId, kind] = parts;
  if (!isDeviceId(deviceId) || !ALL_KINDS.includes(kind)) return null;
  return { deviceId, kind };
}

module.exports = { topicFor, subscriptionTopics, parseTopic };
