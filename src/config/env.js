/**
 * @file Central configuration loaded from environment variables.
 * Every setting of the application is read here, once, so the rest of the
 * code never touches `process.env` directly (easier to test and to audit).
 * @module config/env
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const env = process.env.NODE_ENV || 'development';

/**
 * Reads an environment variable and falls back to a default value.
 * @param {string} name - Variable name.
 * @param {string} [fallback] - Value used when the variable is not defined.
 * @returns {string|undefined} The resolved value.
 */
function read(name, fallback) {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

/**
 * Application configuration object.
 * @type {object}
 */
const config = {
  env,
  isProduction: env === 'production',
  isTest: env === 'test',
  port: Number(read('PORT', 3000)),

  /** Public URL of the front-end, used to build links in e-mails and payment redirects. */
  appUrl: read('APP_URL', 'http://localhost:5173'),

  db: {
    dialect: read('DB_DIALECT', 'mysql'),
    host: read('DB_HOST', '127.0.0.1'),
    port: Number(read('DB_PORT', 3306)),
    name: read('DB_NAME', 'knowledge_learning'),
    user: read('DB_USER', 'kl_app'),
    password: read('DB_PASSWORD', ''),
    /** Only used by the SQLite dialect (tests / quick demo). */
    storage: read('DB_STORAGE', ':memory:'),
    logging: read('DB_LOGGING', 'false') === 'true',
  },

  security: {
    jwtSecret: read('JWT_SECRET', 'dev-only-jwt-secret-change-me'),
    jwtExpiresIn: read('JWT_EXPIRES_IN', '2h'),
    csrfSecret: read('CSRF_SECRET', 'dev-only-csrf-secret-change-me'),
    bcryptRounds: Number(read('BCRYPT_ROUNDS', 12)),
    /** Validity of an account activation link, in hours. */
    activationTtlHours: Number(read('ACTIVATION_TTL_HOURS', 24)),
  },

  mail: {
    host: read('SMTP_HOST'),
    port: Number(read('SMTP_PORT', 587)),
    user: read('SMTP_USER'),
    password: read('SMTP_PASSWORD'),
    from: read('MAIL_FROM', 'Knowledge Learning <no-reply@knowledge-learning.test>'),
  },

  payment: {
    /** "stripe" (sandbox / test mode) or "fake" (offline simulation). */
    provider: read('PAYMENT_PROVIDER', read('STRIPE_SECRET_KEY') ? 'stripe' : 'fake'),
    stripeSecretKey: read('STRIPE_SECRET_KEY'),
    stripeWebhookSecret: read('STRIPE_WEBHOOK_SECRET'),
    currency: read('CURRENCY', 'eur'),
  },

  admin: {
    email: read('ADMIN_EMAIL', 'admin@knowledge-learning.test'),
    password: read('ADMIN_PASSWORD', 'Admin!2026secure'),
  },
};

if (config.isProduction) {
  // Defensive check: never start a production server with the development secrets.
  ['jwtSecret', 'csrfSecret'].forEach((key) => {
    if (config.security[key].startsWith('dev-only')) {
      throw new Error(`Missing secure value for ${key} in production`);
    }
  });
}

module.exports = config;
