/**
 * @file Shared audit columns added to every table.
 * @module models/audit
 */

const { DataTypes } = require('sequelize');

/**
 * Returns the `created_by` / `updated_by` column definitions.
 * `created_at` / `updated_at` are handled by Sequelize timestamps.
 * Both reference `users.id` and are nullable (seed data and self-registration
 * have no acting user at creation time).
 * @returns {object} Sequelize attribute definitions.
 */
function auditColumns() {
  return {
    createdBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
    updatedBy: { type: DataTypes.INTEGER.UNSIGNED, allowNull: true },
  };
}

module.exports = { auditColumns };
