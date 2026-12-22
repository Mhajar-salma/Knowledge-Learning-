/**
 * @file Authentication and authorisation middlewares.
 * The JWT lives in an httpOnly cookie, so JavaScript in the browser cannot
 * read it (protection against token theft by XSS).
 * @module middlewares/auth
 */

const HttpError = require('../utils/HttpError');

/** Name of the authentication cookie. */
const AUTH_COOKIE = 'kl_token';

/**
 * Loads `req.user` from the cookie when present (never blocks the request).
 * @param {AuthService} authService - Auth service.
 * @returns {Function} Express middleware.
 */
function loadUser(authService) {
  return async (req, res, next) => {
    try {
      req.user = await authService.getUserFromToken(req.cookies[AUTH_COOKIE]);
      next();
    } catch (err) {
      next(err);
    }
  };
}

/**
 * Rejects anonymous requests with 401.
 * @param {object} req - Request.
 * @param {object} res - Response.
 * @param {Function} next - Next.
 * @returns {void}
 */
function requireAuth(req, res, next) {
  if (!req.user) return next(HttpError.unauthorized());
  return next();
}

/**
 * Allows only the given roles (403 otherwise).
 * @param {...string} roles - Allowed role names.
 * @returns {Function} Express middleware.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(HttpError.unauthorized());
    if (!req.user.role || !roles.includes(req.user.role.name)) return next(HttpError.forbidden());
    return next();
  };
}

/**
 * Options of the authentication cookie.
 * @param {object} config - Configuration.
 * @returns {object} Cookie options.
 */
function authCookieOptions(config) {
  return {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 2 * 60 * 60 * 1000,
  };
}

module.exports = {
  AUTH_COOKIE, loadUser, requireAuth, requireRole, authCookieOptions,
};
