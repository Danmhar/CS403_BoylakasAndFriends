'use strict';

const dns = require('dns');
const mongoose = require('mongoose');

/**
  Connects to MongoDB. mongodb+srv:// addresses need DNS SRV/TXT lookups, and Node uses
  its own resolver for them. If that resolver cannot reach your router's DNS (queryTxt
  ETIMEOUT), pass public DNS servers such as ['8.8.8.8', '1.1.1.1'].
*/
async function connectDatabase(uri, dnsServers = []) {
  if (dnsServers.length > 0) dns.setServers(dnsServers);
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}

module.exports = { connectDatabase };
