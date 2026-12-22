/**
 * @file Test helper: builds an isolated application on an in-memory SQLite
 * database, with a mail transport that records messages instead of sending them.
 */

const { Sequelize } = require('sequelize');
const baseConfig = require('../../src/config/env');
const { buildContainer } = require('../../src/container');
const { FakePaymentProvider } = require('../../src/services/payment');
const { seed } = require('../../src/database/seed');

/**
 * Mail transport storing every message in `sent`.
 * @returns {{sent: object[], sendMail: Function}} Transport.
 */
function createMailRecorder() {
  const sent = [];
  return {
    sent,
    async sendMail(message) { sent.push(message); return { messageId: `test-${sent.length}` }; },
  };
}

/**
 * Builds a fresh container with schema and seed data.
 * @param {object} [overrides] - Extra overrides (paymentProvider...).
 * @returns {Promise<object>} Container + `mails` recorder.
 */
async function createTestContainer(overrides = {}) {
  const config = {
    ...baseConfig,
    env: 'test',
    isTest: true,
    isProduction: false,
    appUrl: 'http://front.test',
    db: { ...baseConfig.db, dialect: 'sqlite', storage: ':memory:' },
    security: { ...baseConfig.security, bcryptRounds: 4 },
    payment: { ...baseConfig.payment, provider: 'fake', stripeWebhookSecret: undefined },
  };
  const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false, define: { underscored: true } });
  const mails = createMailRecorder();
  const silentLogger = { info() {}, warn() {}, error() {} };
  const c = buildContainer({
    config, sequelize, mailTransport: mails, paymentProvider: new FakePaymentProvider(), logger: silentLogger, ...overrides,
  });
  await sequelize.sync({ force: true });
  await seed(c);
  return { ...c, mails };
}

/**
 * Extracts the activation token from the last recorded e-mail.
 * @param {{sent: object[]}} mails - Recorder.
 * @returns {string} Token.
 */
function lastActivationToken(mails) {
  const { text } = mails.sent[mails.sent.length - 1];
  return /token=([a-f0-9]{64})/.exec(text)[1];
}

module.exports = { createTestContainer, lastActivationToken };
