'use strict';

const mqtt = require('mqtt');
const { topicFor, subscriptionTopics } = require('./topics');
const { createMessageHandler } = require('./messageHandler');

/**
  Connects to the broker, stores what the devices publish, and delivers target
  changes. Only ONE backend instance should run with MQTT enabled, because the
  persistent session is tied to the client id.
*/
function startMqtt(mqttConfig, { telemetryService, deviceService, bus, logger = console }) {
  const client = mqtt.connect(mqttConfig.url, {
    username: mqttConfig.username,
    password: mqttConfig.password,
    clientId: mqttConfig.clientId,
    rejectUnauthorized: mqttConfig.rejectUnauthorized,
    clean: false,                  // persistent session: the broker keeps QoS 1 messages while we are asleep
    reconnectPeriod: 5000,
    connectTimeout: 30000
  });

  const publishTarget = (deviceId, target) => {
    client.publish(topicFor(deviceId, 'target'), JSON.stringify({ target }), { qos: 1, retain: true }, (err) => {
      if (err) logger.error(`MQTT: could not publish target for ${deviceId}: ${err.message}`);
    });
  };

  const handle = createMessageHandler({ telemetry: telemetryService, devices: deviceService, publishTarget, logger });

  client.on('connect', () => {
    logger.log('MQTT connected');
    client.subscribe(subscriptionTopics(), { qos: 1 }, (err) => {
      if (err) logger.error(`MQTT: subscribe failed: ${err.message}`);
    });
  });
  client.on('reconnect', () => logger.log('MQTT reconnecting...'));
  client.on('error', (err) => logger.error(`MQTT error: ${err.message}`));
  client.on('message', (topic, payload) => {
    handle(topic, payload).catch((err) => logger.error(`MQTT: failed to handle ${topic}: ${err.message}`));
  });

  bus.on('target-changed', ({ deviceId, target }) => publishTarget(deviceId, target));
  return client;
}

module.exports = { startMqtt };
