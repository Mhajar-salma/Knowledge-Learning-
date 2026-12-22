/**
 * @file Course model ("cursus"): belongs to a theme, contains lessons.
 * Prices are stored in cents (integer) to avoid floating point errors.
 * @module models/Course
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/**
 * Defines the Course model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineCourse(sequelize) {
  return sequelize.define('Course', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    themeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    title: { type: DataTypes.STRING(150), allowNull: false },
    slug: { type: DataTypes.STRING(170), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    priceCents: {
      type: DataTypes.INTEGER.UNSIGNED, allowNull: false, validate: { min: 0 },
    },
    ...auditColumns(),
  }, { tableName: 'courses' });
}

module.exports = { defineCourse };
