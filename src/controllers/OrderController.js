/**
 * @file Purchase endpoints.
 * @module controllers/OrderController
 */

/** Purchase endpoints. */
class OrderController {
  /** @param {{orderService: object}} deps - Dependencies. */
  constructor({ orderService }) {
    this.orders = orderService;
  }

  /** POST /api/orders/checkout  body: { type: "course"|"lesson", id } */
  checkout = async (req, res) => {
    res.status(201).json(await this.orders.createCheckout(req.user, req.body));
  };

  /** POST /api/orders/confirm  body: { sessionId } */
  confirm = async (req, res) => {
    const order = await this.orders.confirmPayment(req.user, req.body && req.body.sessionId);
    res.json({ order });
  };

  /** POST /api/orders/:id/cancel */
  cancel = async (req, res) => {
    res.json({ order: await this.orders.cancel(req.user, req.params.id) });
  };

  /** GET /api/orders (current user's history) */
  list = async (req, res) => {
    res.json({ orders: await this.orders.listForUser(req.user) });
  };

  /** POST /api/webhooks/stripe (raw body, signed by Stripe) */
  stripeWebhook = async (req, res) => {
    await this.orders.handleStripeWebhook(req.body, req.headers['stripe-signature']);
    res.json({ received: true });
  };
}

module.exports = OrderController;
