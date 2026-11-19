'use strict';

require('dotenv').config();

const REQUIRED = ['MONGODB_URI', 'API_KEY', 'DASHBOARD_PIN'];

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
    dnsServers: (env.DNS_SERVERS || '').split(',').map((s) => s.trim()).filter(Boolean)
  });
}

module.exports = { loadConfig };
