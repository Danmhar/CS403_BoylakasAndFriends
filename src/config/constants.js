'use strict';

/** Fixed, non-secret settings shared across the backend. */
module.exports = Object.freeze({
  DEFAULT_DEVICE_ID: 'esp32-01',
  DEFAULT_TARGET_C: 30,
  TARGET_MIN_C: 10,
  TARGET_MAX_C: 40,
  ONLINE_WINDOW_MS: 60 * 1000,        // a device is "online" if seen in the last 60 s
  READING_RETENTION_DAYS: 30,         // keeps the free 512 MB database from filling up
  EVENT_RETENTION_DAYS: 180,
  MAX_BODY_SIZE: '10kb',
  MAX_EVENT_AGE_SEC: 24 * 60 * 60,
  MQTT_TOPIC_PREFIX: 'thermostat',
  EVENT_TYPES: Object.freeze(['FAN_ON', 'FAN_OFF', 'TARGET_REACHED', 'TARGET_SET', 'BOOT'])
});
