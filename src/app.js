/**
 * @file Express application (without network listening, so tests can use it
 * with supertest).
 * @module app
 */

const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const asyncHandler = require('./utils/asyncHandler');
const { loadUser } = require('./middlewares/auth');
const { notFound, errorHandler } = require('./middlewares/errorHandler');
const { createRouter } = require('./routes');

/**
 * Creates the Express application.
 * @param {object} c - Dependency container from `buildContainer`.
 * @returns {object} App.
 */
function createApp(c) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'frame-src': ["'self'", 'https://www.youtube-nocookie.com'],
      },
    },
  }));
  if (!c.config.isTest) app.use(morgan('dev'));

  // Stripe webhook needs the raw body to check the signature: declared
  // before the JSON parser and outside the CSRF protection (it is signed).
  app.post(
    '/api/webhooks/stripe',
    express.raw({ type: 'application/json' }),
    asyncHandler(c.orderController.stripeWebhook),
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use(c.csrf.ensureSession);
  app.use(c.csrf.csrfProtection); // every POST/PUT/PATCH/DELETE needs a valid token
  app.use(loadUser(c.authService));

  app.use('/api', createRouter(c));
  app.use('/api', notFound);

  // In production the built Vue application is served by the same server.
  const distDir = path.resolve(__dirname, '../../frontend/dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(distDir, 'index.html')));
  }

  app.use(errorHandler(c.logger));
  return app;
}

module.exports = { createApp };
