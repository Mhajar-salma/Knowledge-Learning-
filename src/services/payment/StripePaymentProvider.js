/**
 * @file Payment provider backed by Stripe Checkout in TEST mode (sandbox).
 * With a `sk_test_...` key no real money moves; test card 4242 4242 4242 4242.
 * @module services/payment/StripePaymentProvider
 */

const Stripe = require('stripe');

/** Stripe Checkout adapter. */
class StripePaymentProvider {
  /**
   * @param {object} opts - Options.
   * @param {string} opts.secretKey - Stripe secret key (sk_test_...).
   * @param {string} opts.currency - ISO currency (eur).
   * @param {object} [opts.client] - Stripe client (injected in tests).
   */
  constructor({ secretKey, currency, client }) {
    if (!client && !secretKey) throw new Error('STRIPE_SECRET_KEY is required for the Stripe provider');
    this.name = 'stripe';
    this.currency = currency;
    this.stripe = client || new Stripe(secretKey);
  }

  /**
   * Creates a hosted Checkout session.
   * @param {object} params - Parameters.
   * @param {{id: number}} params.order - Order being paid.
   * @param {Array<object>} params.items - Lines.
   * @param {string} params.customerEmail - Buyer e-mail.
   * @param {string} params.successUrl - Redirect URL after payment.
   * @param {string} params.cancelUrl - Redirect URL on cancel.
   * @returns {Promise<{reference: string, url: string}>} Session id and URL.
   */
  async createCheckoutSession({ order, items, customerEmail, successUrl, cancelUrl }) {
    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: customerEmail,
      client_reference_id: String(order.id),
      metadata: { orderId: String(order.id) },
      line_items: items.map((item) => ({
        quantity: 1,
        price_data: {
          currency: this.currency,
          unit_amount: item.unitPriceCents,
          product_data: { name: item.label },
        },
      })),
      success_url: `${successUrl}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: cancelUrl,
    });
    return { reference: session.id, url: session.url };
  }

  /**
   * Asks Stripe whether a session has been paid.
   * @param {string} reference - Checkout session id.
   * @returns {Promise<{paid: boolean, amountCents: (number|null)}>} Status.
   */
  async getPaymentStatus(reference) {
    const session = await this.stripe.checkout.sessions.retrieve(reference);
    return { paid: session.payment_status === 'paid', amountCents: session.amount_total ?? null };
  }

  /**
   * Verifies the signature of a webhook call and returns the event.
   * @param {Buffer} rawBody - Raw request body.
   * @param {string} signature - `Stripe-Signature` header.
   * @param {string} secret - Webhook signing secret.
   * @returns {object} Stripe event.
   */
  parseWebhookEvent(rawBody, signature, secret) {
    return this.stripe.webhooks.constructEvent(rawBody, signature, secret);
  }
}

module.exports = StripePaymentProvider;
