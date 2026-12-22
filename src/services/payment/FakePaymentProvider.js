/**
 * @file Offline payment simulator, used by the automated tests and as a
 * fallback when no Stripe test key is configured. Every checkout is
 * immediately "paid" and redirects straight to the success page.
 * @module services/payment/FakePaymentProvider
 */

const crypto = require('crypto');

/** Fake provider with the same interface as StripePaymentProvider. */
class FakePaymentProvider {
  constructor() {
    this.name = 'fake';
  }

  /**
   * @param {object} params - Same parameters as the Stripe provider.
   * @returns {Promise<{reference: string, url: string}>} Fake session.
   */
  async createCheckoutSession({ successUrl }) {
    const reference = `fake_${crypto.randomBytes(12).toString('hex')}`;
    return { reference, url: `${successUrl}?session_id=${reference}` };
  }

  /**
   * @param {string} reference - Session id.
   * @returns {Promise<{paid: boolean, amountCents: null}>} Always paid for fake references.
   */
  async getPaymentStatus(reference) {
    return { paid: typeof reference === 'string' && reference.startsWith('fake_'), amountCents: null };
  }
}

module.exports = FakePaymentProvider;
