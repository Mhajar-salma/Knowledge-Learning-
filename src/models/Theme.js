/**
 * @file Theme model: highest level of the catalogue (Music, Computing...).
 * @module models/Theme
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/**
 * Defines the Theme model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineTheme(sequelize) {
  return sequelize.define('Theme', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    slug: { type: DataTypes.STRING(120), allowNull: false, unique: true },
    description: { type: DataTypes.TEXT, allowNull: true },
    ...auditColumns(),
  }, { tableName: 'themes' });
}

module.exports = { defineTheme };
