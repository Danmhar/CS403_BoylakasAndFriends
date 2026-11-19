'use strict';

/** Lets controllers be async functions: a rejected promise is passed to the error handler. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
