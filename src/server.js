'use strict';

const { loadConfig } = require('./config');
const { connectDatabase } = require('./database/connection');
const { createApp } = require('./app');

async function main() {
  const config = loadConfig();
  await connectDatabase(config.mongoUri, config.dnsServers);
  createApp(config).listen(config.port, () => {
    console.log(`Server listening on port ${config.port}`);
  });
}

main().catch((err) => {
  console.error('Startup failed:', err.message);
  process.exit(1);
});
