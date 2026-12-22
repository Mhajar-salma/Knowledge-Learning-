/**
 * @file CSRF protection with the `csrf-csrf` middleware (double submit
 * cookie pattern). The front-end first calls `GET /api/csrf-token`, then
 * sends the token in the `X-CSRF-Token` header of every POST/PUT/PATCH/DELETE
 * request. A forged form on another site cannot read that token, so its
 * requests are rejected with 403.
 * @module middlewares/csrf
 */

const crypto = require('crypto');
const { doubleCsrf } = require('csrf-csrf');

/** Cookie identifying the browser session (used to bind CSRF tokens). */
const SESSION_COOKIE = 'kl_sid';

/**
 * Builds the CSRF utilities.
 * @param {object} config - Configuration.
 * @returns {{ensureSession: Function, csrfProtection: Function, generateToken: Function}} Utilities.
 */
function createCsrf(config) {
  const { doubleCsrfProtection, generateCsrfToken } = doubleCsrf({
    getSecret: () => config.security.csrfSecret,
    getSessionIdentifier: (req) => req.cookies[SESSION_COOKIE] || '',
    cookieName: config.isProduction ? '__Host-kl.x-csrf-token' : 'kl.x-csrf-token',
    cookieOptions: {
      sameSite: 'strict', path: '/', secure: config.isProduction, httpOnly: true,
    },
    getCsrfTokenFromRequest: (req) => req.headers['x-csrf-token'],
  });

  /**
   * Gives every browser a random session identifier cookie.
   * @param {object} req - Request.
   * @param {object} res - Response.
   * @param {Function} next - Next.
   * @returns {void}
   */
  function ensureSession(req, res, next) {
    if (!req.cookies[SESSION_COOKIE]) {
      const sid = crypto.randomBytes(24).toString('hex');
      res.cookie(SESSION_COOKIE, sid, {
        httpOnly: true, sameSite: 'strict', secure: config.isProduction, path: '/',
      });
      req.cookies[SESSION_COOKIE] = sid;
    }
    next();
  }

  return { ensureSession, csrfProtection: doubleCsrfProtection, generateToken: generateCsrfToken };
}

module.exports = { createCsrf, SESSION_COOKIE };
