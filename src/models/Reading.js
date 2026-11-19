'use strict';

const mongoose = require('mongoose');
const { READING_RETENTION_DAYS } = require('../config/constants');

const readingSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },
  temp: { type: Number, required: true },
  hum: { type: Number, required: true },
  fan: { type: Boolean, required: true },
  target: { type: Number, required: true },
  // MongoDB deletes the document automatically after the retention period (TTL index)
  createdAt: { type: Date, default: Date.now, expires: READING_RETENTION_DAYS * 86400 }
});
readingSchema.index({ deviceId: 1, createdAt: -1 });

module.exports = mongoose.model('Reading', readingSchema);
