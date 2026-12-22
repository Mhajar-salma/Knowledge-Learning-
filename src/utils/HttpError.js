/**
 * @file Error class carrying an HTTP status, thrown by services and turned
 * into a JSON response by the error-handling middleware.
 * @module utils/HttpError
 */

/**
 * Application error with an HTTP status code.
 * @extends Error
 */
class HttpError extends Error {
  /**
   * @param {number} status - HTTP status code (400, 401, 403, 404, 409...).
   * @param {string} message - Message safe to show to the end user.
   * @param {object} [details] - Optional extra information (e.g. field errors).
   */
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }

  /** @param {string} msg @param {object} [details] @returns {HttpError} 400 */
  static badRequest(msg, details) { return new HttpError(400, msg, details); }

  /** @param {string} [msg] @returns {HttpError} 401 */
  static unauthorized(msg = 'Authentification requise') { return new HttpError(401, msg); }

  /** @param {string} [msg] @returns {HttpError} 403 */
  static forbidden(msg = 'Accès refusé') { return new HttpError(403, msg); }

  /** @param {string} [msg] @returns {HttpError} 404 */
  static notFound(msg = 'Ressource introuvable') { return new HttpError(404, msg); }

  /** @param {string} msg @returns {HttpError} 409 */
  static conflict(msg) { return new HttpError(409, msg); }
}

module.exports = HttpError;
