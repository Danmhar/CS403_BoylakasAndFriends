'use strict';

require('dotenv').config();

const REQUIRED = ['MONGODB_URI', 'API_KEY', 'DASHBOARD_PIN'];

function loadMqttConfig(env) {
  if (!env.MQTT_URL) return null;                       // MQTT is optional: leave MQTT_URL unset to run without it
  if (!env.MQTT_USERNAME || !env.MQTT_PASSWORD) {
    throw new Error('MQTT_URL is set, so MQTT_USERNAME and MQTT_PASSWORD are required');
  }
  return Object.freeze({
    url: env.MQTT_URL,
    username: env.MQTT_USERNAME,
    password: env.MQTT_PASSWORD,
    clientId: env.MQTT_CLIENT_ID || 'thermostat-backend',
    // Set MQTT_TLS_INSECURE=true only if the broker's certificate is rejected (skips certificate checking)
    rejectUnauthorized: env.MQTT_TLS_INSECURE !== 'true'
  });
}

/** Reads and validates environment variables. Throws if a required one is missing. */
function loadConfig(env = process.env) {
  const missing = REQUIRED.filter((key) => !env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }
  return Object.freeze({
    port: Number(env.PORT) || 3000,
    mongoUri: env.MONGODB_URI,
    apiKey: env.API_KEY,
    dashboardPin: env.DASHBOARD_PIN,
    // Optional: DNS servers for Node's own resolver, e.g. "8.8.8.8,1.1.1.1"
    dnsServers: (env.DNS_SERVERS || '').split(',').map((s) => s.trim()).filter(Boolean),
    mqtt: loadMqttConfig(env)
  });
}

module.exports = { loadConfig };
