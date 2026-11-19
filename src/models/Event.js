'use strict';

const mongoose = require('mongoose');
const { EVENT_TYPES, EVENT_RETENTION_DAYS } = require('../config/constants');

const eventSchema = new mongoose.Schema({
  deviceId: { type: String, required: true },
  type: { type: String, enum: EVENT_TYPES, required: true },
  temp: { type: Number, default: null },
  hum: { type: Number, default: null },
  target: { type: Number, default: null },
  createdAt: { type: Date, default: Date.now, expires: EVENT_RETENTION_DAYS * 86400 }
});
eventSchema.index({ deviceId: 1, createdAt: -1 });

module.exports = mongoose.model('Event', eventSchema);
