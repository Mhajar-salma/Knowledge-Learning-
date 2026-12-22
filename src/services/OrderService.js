/**
 * @file E-commerce logic: checkout of a course or a lesson, payment
 * confirmation and granting of access rights.
 * @module services/OrderService
 */

const HttpError = require('../utils/HttpError');
const { parseId } = require('../validators/common');
const { ORDER_STATUS, ITEM_TYPE } = require('../models');

/** Purchase workflow. */
class OrderService {
  /**
   * @param {object} deps - Dependencies.
   * @param {Sequelize} deps.sequelize - Connection (transactions).
   * @param {object} deps.orderRepository - Orders DAO.
   * @param {object} deps.courseRepository - Courses DAO.
   * @param {object} deps.lessonRepository - Lessons DAO.
   * @param {object} deps.userLessonRepository - Access rights DAO.
   * @param {object} deps.paymentProvider - Stripe or fake provider.
   * @param {object} deps.config - Configuration.
   */
  constructor({
    sequelize, orderRepository, courseRepository, lessonRepository,
    userLessonRepository, paymentProvider, config,
  }) {
    this.sequelize = sequelize;
    this.orders = orderRepository;
    this.courses = courseRepository;
    this.lessons = lessonRepository;
    this.accesses = userLessonRepository;
    this.payment = paymentProvider;
    this.config = config;
  }

  /**
   * Resolves what is being bought. Prices always come from the database,
   * never from the client.
   * @param {string} type - "course" or "lesson".
   * @param {number} id - Product id.
   * @returns {Promise<{item: object, lessonIds: number[]}>} Order line and unlocked lessons.
   * @private
   */
  async resolveProduct(type, id) {
    if (type === ITEM_TYPE.COURSE) {
      const course = await this.courses.findById(id);
      if (!course) throw HttpError.notFound('Cursus introuvable.');
      const lessonIds = await this.courses.findLessonIds(course.id);
      return {
        item: {
          itemType: ITEM_TYPE.COURSE, courseId: course.id, label: `Cursus : ${course.title}`, unitPriceCents: course.priceCents,
        },
        lessonIds,
      };
    }
    if (type === ITEM_TYPE.LESSON) {
      const lesson = await this.lessons.findById(id);
      if (!lesson) throw HttpError.notFound('Leçon introuvable.');
      return {
        item: {
          itemType: ITEM_TYPE.LESSON, lessonId: lesson.id, label: `Leçon : ${lesson.title}`, unitPriceCents: lesson.priceCents,
        },
        lessonIds: [lesson.id],
      };
    }
    throw HttpError.badRequest('Type de produit invalide (course ou lesson).');
  }

  /**
   * Starts a checkout: creates a pending order and a payment session.
   * @param {object} user - Authenticated user.
   * @param {object} input - Body `{ type, id }`.
   * @returns {Promise<{orderId: number, checkoutUrl: string}>} Where to redirect the buyer.
   * @throws {HttpError} 403 if the account is not activated, 409 if already owned.
   */
  async createCheckout(user, input = {}) {
    if (!user.isActive) {
      throw HttpError.forbidden('Activez votre compte (lien reçu par e-mail) avant de faire un achat.');
    }
    const id = parseId(input.id);
    if (!id) throw HttpError.badRequest('Identifiant de produit invalide.');

    const { item, lessonIds } = await this.resolveProduct(input.type, id);
    if (!lessonIds.length) throw HttpError.badRequest('Ce cursus ne contient encore aucune leçon.');
    const owned = await this.accesses.findOwnedLessonIds(user.id, lessonIds);
    if (owned.length === lessonIds.length) throw HttpError.conflict('Vous possédez déjà ce contenu.');

    const order = await this.orders.createWithItems({
      userId: user.id,
      status: ORDER_STATUS.PENDING,
      totalCents: item.unitPriceCents,
      currency: this.config.payment.currency,
      paymentProvider: this.payment.name,
    }, [item], user.id);

    const session = await this.payment.createCheckoutSession({
      order,
      items: [item],
      customerEmail: user.email,
      successUrl: `${this.config.appUrl}/paiement/succes`,
      cancelUrl: `${this.config.appUrl}/paiement/annule?order=${order.id}`,
    });
    await this.orders.update(order.id, { paymentReference: session.reference }, user.id);
    return { orderId: order.id, checkoutUrl: session.url };
  }

  /**
   * Confirms a payment after the redirect from the payment page. Asks the
   * provider for the real status (the redirect alone proves nothing), then
   * marks the order as paid and unlocks the lessons in one transaction.
   * Calling it several times is harmless (idempotent).
   * @param {object} user - Authenticated user.
   * @param {*} reference - Checkout session id from the URL.
   * @returns {Promise<object>} The paid order.
   */
  async confirmPayment(user, reference) {
    if (typeof reference !== 'string' || reference.length < 5 || reference.length > 255) {
      throw HttpError.badRequest('Référence de paiement invalide.');
    }
    const order = await this.orders.findByReference(reference);
    if (!order || order.userId !== user.id) throw HttpError.notFound('Commande introuvable.');
    if (order.status === ORDER_STATUS.PAID) return order;
    if (order.status !== ORDER_STATUS.PENDING) throw HttpError.conflict('Cette commande n\'est plus payable.');

    const status = await this.payment.getPaymentStatus(reference);
    if (!status.paid) throw new HttpError(402, 'Le paiement n\'a pas été validé.');
    if (status.amountCents !== null && status.amountCents !== order.totalCents) {
      await this.orders.update(order.id, { status: ORDER_STATUS.FAILED }, user.id);
      throw HttpError.conflict('Montant payé incohérent : commande refusée.');
    }
    return this.markPaid(order);
  }

  /**
   * Marks an order as paid and grants access to the purchased lessons.
   * @param {object} order - Order with its items.
   * @returns {Promise<object>} Updated order.
   * @private
   */
  async markPaid(order) {
    return this.sequelize.transaction(async (transaction) => {
      const opts = { transaction };
      const lessonIds = [];
      // eslint-disable-next-line no-restricted-syntax
      for (const item of order.items) {
        if (item.itemType === ITEM_TYPE.COURSE && item.courseId) {
          // eslint-disable-next-line no-await-in-loop
          lessonIds.push(...await this.courses.findLessonIds(item.courseId, opts));
        } else if (item.lessonId) {
          lessonIds.push(item.lessonId);
        }
      }
      await this.accesses.grantAccess(order.userId, lessonIds, order.id, opts);
      await this.orders.update(order.id, { status: ORDER_STATUS.PAID, paidAt: new Date() }, order.userId, opts);
      return this.orders.findByReference(order.paymentReference, opts);
    });
  }

  /**
   * Handles a Stripe webhook (`checkout.session.completed`), so access is
   * granted even if the buyer closes the browser before the redirect.
   * @param {Buffer} rawBody - Raw body.
   * @param {string} signature - Stripe-Signature header.
   * @returns {Promise<boolean>} True if an order was updated.
   */
  async handleStripeWebhook(rawBody, signature) {
    const secret = this.config.payment.stripeWebhookSecret;
    if (!secret || typeof this.payment.parseWebhookEvent !== 'function') {
      throw HttpError.badRequest('Webhook non configuré.');
    }
    let event;
    try {
      event = this.payment.parseWebhookEvent(rawBody, signature, secret);
    } catch (err) {
      throw HttpError.badRequest('Signature de webhook invalide.');
    }
    if (event.type !== 'checkout.session.completed') return false;
    const session = event.data.object;
    const order = await this.orders.findByReference(session.id);
    if (!order || order.status !== ORDER_STATUS.PENDING || session.payment_status !== 'paid') return false;
    await this.markPaid(order);
    return true;
  }

  /**
   * Cancels a pending order (buyer clicked "back" on the payment page).
   * @param {object} user - Owner.
   * @param {*} rawId - Order id.
   * @returns {Promise<object>} Order.
   */
  async cancel(user, rawId) {
    const id = parseId(rawId);
    const order = id && await this.orders.findById(id);
    if (!order || order.userId !== user.id) throw HttpError.notFound('Commande introuvable.');
    if (order.status !== ORDER_STATUS.PENDING) return order;
    return this.orders.update(order.id, { status: ORDER_STATUS.CANCELLED }, user.id);
  }

  /**
   * @param {object} user - Owner.
   * @returns {Promise<object[]>} Order history.
   */
  listForUser(user) {
    return this.orders.findByUser(user.id);
  }
}

module.exports = OrderService;
