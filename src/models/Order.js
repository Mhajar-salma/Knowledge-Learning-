/**
 * @file Order model: one checkout attempt by a user.
 * @module models/Order
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/** Possible order statuses. */
const ORDER_STATUS = Object.freeze({
  PENDING: 'pending', PAID: 'paid', CANCELLED: 'cancelled', FAILED: 'failed',
});

/**
 * Defines the Order model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineOrder(sequelize) {
  return sequelize.define('Order', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    status: {
      type: DataTypes.ENUM(...Object.values(ORDER_STATUS)),
      allowNull: false,
      defaultValue: ORDER_STATUS.PENDING,
      validate: { isIn: [Object.values(ORDER_STATUS)] },
    },
    totalCents: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'eur' },
    paymentProvider: { type: DataTypes.STRING(20), allowNull: false },
    /** Checkout session id returned by the payment provider. */
    paymentReference: { type: DataTypes.STRING(255), allowNull: true, unique: true },
    paidAt: { type: DataTypes.DATE, allowNull: true },
    ...auditColumns(),
  }, { tableName: 'orders' });
}

module.exports = { defineOrder, ORDER_STATUS };
