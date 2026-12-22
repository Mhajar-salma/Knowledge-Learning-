/**
 * @file Chooses the payment provider from the configuration.
 * @module services/payment
 */

const StripePaymentProvider = require('./StripePaymentProvider');
const FakePaymentProvider = require('./FakePaymentProvider');

/**
 * @param {object} config - Application configuration.
 * @param {Console} [logger] - Logger.
 * @returns {StripePaymentProvider|FakePaymentProvider} Provider instance.
 */
function createPaymentProvider(config, logger = console) {
  if (config.payment.provider === 'stripe') {
    return new StripePaymentProvider({
      secretKey: config.payment.stripeSecretKey,
      currency: config.payment.currency,
    });
  }
  if (!config.isTest) logger.warn('[payment] Using the FAKE payment provider (no Stripe key configured).');
  return new FakePaymentProvider();
}

module.exports = { createPaymentProvider, StripePaymentProvider, FakePaymentProvider };
