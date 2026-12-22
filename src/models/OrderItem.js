/**
 * @file OrderItem model: a purchased product (a whole course or one lesson).
 * The label and unit price are copied at purchase time so the order history
 * stays correct even if the catalogue changes later.
 * @module models/OrderItem
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/** Kinds of product that can be bought. */
const ITEM_TYPE = Object.freeze({ COURSE: 'course', LESSON: 'lesson' });

/**
 * Defines the OrderItem model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineOrderItem(sequelize) {
  return sequelize.define('OrderItem', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    orderId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    itemType: {
      type: DataTypes.ENUM(...Object.values(ITEM_TYPE)),
      allowNull: false,
      validate: { isIn: [Object.values(ITEM_TYPE)] },
    },
    courseId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    lessonId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    label: { type: DataTypes.STRING(200), allowNull: false },
    unitPriceCents: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    ...auditColumns(),
  }, { tableName: 'order_items' });
}

module.exports = { defineOrderItem, ITEM_TYPE };
