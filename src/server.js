'use strict';

const { loadConfig } = require('./config');
const { connectDatabase } = require('./database/connection');
const { createApp } = require('./app');
const { startMqtt } = require('./mqtt');
const { attachRealtime } = require('./realtime');
const telemetryService = require('./services/telemetryService');
const deviceService = require('./services/deviceService');
const bus = require('./utils/bus');

async function main() {
  const config = loadConfig();
  await connectDatabase(config.mongoUri, config.dnsServers);

  if (config.mqtt) {
    startMqtt(config.mqtt, { telemetryService, deviceService, bus });
  } else {
    console.log('MQTT disabled (MQTT_URL is not set)');
  }

  const server = createApp(config).listen(config.port, () => {
    console.log(`Server listening on port ${config.port}`);
  });
  attachRealtime(server, { bus });
}

main().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
