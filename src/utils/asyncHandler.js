/**
 * @file Wraps an async Express handler so rejected promises reach `next()`.
 * @module utils/asyncHandler
 */

/**
 * @param {Function} fn - Async request handler `(req, res, next) => Promise`.
 * @returns {Function} Express-compatible handler.
 */
function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = asyncHandler;
