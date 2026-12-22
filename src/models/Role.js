/**
 * @file Role model: "admin", "client" or "editor".
 * @module models/Role
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/** Names of the roles known by the application. */
const ROLES = Object.freeze({ ADMIN: 'admin', CLIENT: 'client', EDITOR: 'editor' });

/**
 * Defines the Role model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineRole(sequelize) {
  return sequelize.define('Role', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(30), allowNull: false, unique: true },
    label: { type: DataTypes.STRING(60), allowNull: false },
    ...auditColumns(),
  }, { tableName: 'roles' });
}

module.exports = { defineRole, ROLES };
