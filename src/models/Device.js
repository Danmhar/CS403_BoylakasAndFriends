'use strict';

const mongoose = require('mongoose');
const { DEFAULT_TARGET_C } = require('../config/constants');

const deviceSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, unique: true },
  target: { type: Number, default: DEFAULT_TARGET_C },
  lastSeen: { type: Date, default: null },
  online: { type: Boolean, default: false }
});

module.exports = mongoose.model('Device', deviceSchema);
