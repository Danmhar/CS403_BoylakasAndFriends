'use strict';

const dns = require('dns');
const mongoose = require('mongoose');

async function connectDatabase(uri, dnsServers = []) {
  if (dnsServers.length > 0) dns.setServers(dnsServers);
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = { connectDatabase };