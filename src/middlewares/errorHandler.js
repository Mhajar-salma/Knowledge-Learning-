/**
 * @file Last middlewares: 404 for unknown API routes and JSON error output.
 * Internal errors are logged but their details are never sent to the client.
 * @module middlewares/errorHandler
 */

const HttpError = require('../utils/HttpError');

/**
 * @param {object} req - Request.
 * @param {object} res - Response.
 * @param {Function} next - Next.
 * @returns {void}
 */
function notFound(req, res, next) {
  next(HttpError.notFound('Route introuvable.'));
}

/**
 * Builds the error handler.
 * @param {Console} [logger] - Logger.
 * @returns {Function} Express error middleware.
 */
function errorHandler(logger = console) {
  // eslint-disable-next-line no-unused-vars
  return (err, req, res, next) => {
    if (err && err.code === 'EBADCSRFTOKEN') {
      return res.status(403).json({ error: 'Jeton CSRF invalide ou manquant.' });
    }
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message, details: err.details });
    }
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'JSON invalide.' });
    }
    if (err && err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ error: 'Cette valeur existe déjà.' });
    }
    logger.error(err);
    return res.status(500).json({ error: 'Erreur interne du serveur.' });
  };
}

module.exports = { notFound, errorHandler };
