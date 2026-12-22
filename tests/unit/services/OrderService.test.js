/**
 * Unit tests: purchase of a course and of a lesson.
 */

const { createTestContainer } = require('../../helpers/testContainer');
const OrderService = require('../../../src/services/OrderService');
const { StripePaymentProvider } = require('../../../src/services/payment');

let c;
let client;
beforeEach(async () => {
  c = await createTestContainer();
  client = await c.userRepository.findByIdWithRole(2); // demo client (active)
});
afterEach(() => c.sequelize.close());

/** @param {string} url @returns {string} session_id parameter */
const sessionOf = (url) => new URL(url).searchParams.get('session_id');

describe('OrderService - buying a course', () => {
  test('creates a pending order priced from the database', async () => {
    const { orderId, checkoutUrl } = await c.orderService.createCheckout(client, { type: 'course', id: 1, priceCents: 1 });
    const order = await c.orderRepository.findById(orderId);
    expect(order.status).toBe('pending');
    expect(order.totalCents).toBe(5000); // the 1 cent sent by the client is ignored
    expect(checkoutUrl).toContain('http://front.test/paiement/succes');
  });

  test('confirmation unlocks every lesson of the course', async () => {
    const { checkoutUrl } = await c.orderService.createCheckout(client, { type: 'course', id: 1 });
    const order = await c.orderService.confirmPayment(client, sessionOf(checkoutUrl));
    expect(order.status).toBe('paid');
    expect(order.paidAt).toBeInstanceOf(Date);
    expect(await c.userLessonRepository.findOwnedLessonIds(client.id, [1, 2, 3])).toEqual([1, 2]);
  });

  test('confirming twice does not duplicate anything (idempotent)', async () => {
    const { checkoutUrl } = await c.orderService.createCheckout(client, { type: 'course', id: 1 });
    await c.orderService.confirmPayment(client, sessionOf(checkoutUrl));
    await c.orderService.confirmPayment(client, sessionOf(checkoutUrl));
    expect(await c.userLessonRepository.count({ userId: client.id })).toBe(2);
  });

  test('refuses to sell a course already owned', async () => {
    const { checkoutUrl } = await c.orderService.createCheckout(client, { type: 'course', id: 1 });
    await c.orderService.confirmPayment(client, sessionOf(checkoutUrl));
    await expect(c.orderService.createCheckout(client, { type: 'course', id: 1 }))
      .rejects.toMatchObject({ status: 409 });
  });
});

describe('OrderService - buying a lesson', () => {
  test('unlocks only that lesson', async () => {
    const { checkoutUrl } = await c.orderService.createCheckout(client, { type: 'lesson', id: 2 });
    await c.orderService.confirmPayment(client, sessionOf(checkoutUrl));
    expect(await c.userLessonRepository.findOwnedLessonIds(client.id, [1, 2])).toEqual([2]);
    const order = (await c.orderRepository.findByUser(client.id))[0];
    expect(order.totalCents).toBe(2600);
    expect(order.items[0].itemType).toBe('lesson');
  });
});

describe('OrderService - security rules', () => {
  test('an account not activated cannot buy', async () => {
    await c.userRepository.update(client.id, { isActive: false });
    const inactive = await c.userRepository.findByIdWithRole(client.id);
    await expect(c.orderService.createCheckout(inactive, { type: 'course', id: 1 }))
      .rejects.toMatchObject({ status: 403 });
  });

  test('invalid product type / id are rejected', async () => {
    await expect(c.orderService.createCheckout(client, { type: 'book', id: 1 })).rejects.toMatchObject({ status: 400 });
    await expect(c.orderService.createCheckout(client, { type: 'course', id: '1;DROP TABLE' })).rejects.toMatchObject({ status: 400 });
    await expect(c.orderService.createCheckout(client, { type: 'course', id: 999 })).rejects.toMatchObject({ status: 404 });
  });

  test("a user cannot confirm someone else's order", async () => {
    const { checkoutUrl } = await c.orderService.createCheckout(client, { type: 'lesson', id: 1 });
    const admin = await c.userRepository.findByIdWithRole(1);
    await expect(c.orderService.confirmPayment(admin, sessionOf(checkoutUrl))).rejects.toMatchObject({ status: 404 });
  });

  test('a cancelled order cannot be confirmed', async () => {
    const { orderId, checkoutUrl } = await c.orderService.createCheckout(client, { type: 'lesson', id: 1 });
    await c.orderService.cancel(client, orderId);
    await expect(c.orderService.confirmPayment(client, sessionOf(checkoutUrl))).rejects.toMatchObject({ status: 409 });
  });
});

describe('OrderService with the Stripe provider (Stripe API mocked)', () => {
  /**
   * Builds an OrderService using a Stripe provider with a fake Stripe client.
   * @param {object} retrieved - What sessions.retrieve() resolves.
   * @returns {{service: OrderService, client: object}} Service and mock.
   */
  function withStripe(retrieved) {
    const stripeClient = {
      checkout: {
        sessions: {
          create: jest.fn().mockResolvedValue({ id: 'cs_test_123', url: 'https://checkout.stripe.com/c/pay/cs_test_123' }),
          retrieve: jest.fn().mockResolvedValue(retrieved),
        },
      },
    };
    const provider = new StripePaymentProvider({ currency: 'eur', client: stripeClient });
    const service = new OrderService({ ...c, paymentProvider: provider });
    return { service, stripeClient };
  }

  test('sends the right amount to Stripe and grants access when paid', async () => {
    const { service, stripeClient } = withStripe({ payment_status: 'paid', amount_total: 6000 });
    const { checkoutUrl } = await service.createCheckout(client, { type: 'course', id: 3 });
    expect(checkoutUrl).toMatch(/^https:\/\/checkout\.stripe\.com/);
    const args = stripeClient.checkout.sessions.create.mock.calls[0][0];
    expect(args.line_items[0].price_data.unit_amount).toBe(6000);
    expect(args.mode).toBe('payment');

    const order = await service.confirmPayment(client, 'cs_test_123');
    expect(order.status).toBe('paid');
    expect(order.paymentProvider).toBe('stripe');
  });

  test('refuses an unpaid session (402)', async () => {
    const { service } = withStripe({ payment_status: 'unpaid', amount_total: 6000 });
    await service.createCheckout(client, { type: 'course', id: 3 });
    await expect(service.confirmPayment(client, 'cs_test_123')).rejects.toMatchObject({ status: 402 });
  });

  test('refuses a session whose amount does not match the order', async () => {
    const { service } = withStripe({ payment_status: 'paid', amount_total: 100 });
    await service.createCheckout(client, { type: 'course', id: 3 });
    await expect(service.confirmPayment(client, 'cs_test_123')).rejects.toMatchObject({ status: 409 });
    expect(await c.userLessonRepository.count({ userId: client.id })).toBe(0);
  });
});
