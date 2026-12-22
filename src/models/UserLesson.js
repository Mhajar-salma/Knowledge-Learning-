/**
 * @file UserLesson model: access right of a user to a lesson (granted by a
 * paid order) and, once the user clicks "validate", the validation date.
 * @module models/UserLesson
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/**
 * Defines the UserLesson model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineUserLesson(sequelize) {
  return sequelize.define('UserLesson', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    lessonId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    orderId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    validatedAt: { type: DataTypes.DATE, allowNull: true },
    ...auditColumns(),
  }, {
    tableName: 'user_lessons',
    indexes: [{ unique: true, fields: ['user_id', 'lesson_id'] }],
  });
}

module.exports = { defineUserLesson };
