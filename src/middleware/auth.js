'use strict';

const crypto = require('crypto');
const HttpError = require('../utils/httpError');

function safeEqual(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function guard(headerName, secret, message) {
  return (req, res, next) =>
    (safeEqual(req.get(headerName), secret) ? next() : next(new HttpError(401, message)));
}

/** requireDevice protects the ESP32 endpoints, requirePin protects changing the target. */
function createAuth({ apiKey, dashboardPin }) {
  return {
    requireDevice: guard('x-api-key', apiKey, 'invalid api key'),
    requirePin: guard('x-dashboard-pin', dashboardPin, 'invalid pin')
  };
}

module.exports = { createAuth };
