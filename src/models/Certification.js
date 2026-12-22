/**
 * @file Certification model: "Knowledge Learning" certificate obtained by a
 * user once every lesson of a theme has been validated.
 * @module models/Certification
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/**
 * Defines the Certification model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineCertification(sequelize) {
  return sequelize.define('Certification', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    themeId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    /** Public, unique certificate number (e.g. KL-2026-000012). */
    certificateCode: { type: DataTypes.STRING(40), allowNull: false, unique: true },
    obtainedAt: { type: DataTypes.DATE, allowNull: false },
    ...auditColumns(),
  }, {
    tableName: 'certifications',
    indexes: [{ unique: true, fields: ['user_id', 'theme_id'] }],
  });
}

module.exports = { defineCertification };
