/**
 * @file Data access for orders and order items.
 * @module repositories/OrderRepository
 */

const BaseRepository = require('./BaseRepository');

/** DAO for the `orders` and `order_items` tables. */
class OrderRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.Order, ['userId', 'status', 'totalCents', 'currency', 'paymentProvider', 'paymentReference', 'paidAt']);
    this.OrderItem = models.OrderItem;
    this.User = models.User;
  }

  /**
   * Creates an order and its items in one call.
   * @param {object} order - Order attributes.
   * @param {object[]} items - Item attributes.
   * @param {number} actorId - Acting user.
   * @param {object} [options] - Sequelize options (transaction).
   * @returns {Promise<any>} Order with `items`.
   */
  async createWithItems(order, items, actorId, options = {}) {
    const created = await this.create(order, actorId, options);
    const rows = items.map((item) => ({
      orderId: created.id,
      itemType: item.itemType,
      courseId: item.courseId ?? null,
      lessonId: item.lessonId ?? null,
      label: item.label,
      unitPriceCents: item.unitPriceCents,
      createdBy: actorId,
      updatedBy: actorId,
    }));
    const createdItems = await this.OrderItem.bulkCreate(rows, options);
    created.setDataValue('items', createdItems);
    return created;
  }

  /**
   * @param {string} reference - Payment provider session id.
   * @param {object} [options] - Sequelize options (transaction, lock).
   * @returns {Promise<any|null>} Order with items.
   */
  findByReference(reference, options = {}) {
    return this.model.findOne({
      where: { paymentReference: reference },
      include: [{ model: this.OrderItem, as: 'items' }],
      ...options,
    });
  }

  /**
   * @param {number} userId - Owner.
   * @returns {Promise<any[]>} Orders of the user, newest first.
   */
  findByUser(userId) {
    return this.model.findAll({
      where: { userId },
      include: [{ model: this.OrderItem, as: 'items' }],
      order: [['createdAt', 'DESC']],
    });
  }

  /**
   * Lists every order with buyer and items (back office).
   * @returns {Promise<any[]>} Orders.
   */
  findAllDetailed() {
    return this.model.findAll({
      include: [
        { model: this.OrderItem, as: 'items' },
        { model: this.User, as: 'user', attributes: ['id', 'email', 'firstName', 'lastName'] },
      ],
      order: [['createdAt', 'DESC']],
    });
  }
}

module.exports = OrderRepository;
