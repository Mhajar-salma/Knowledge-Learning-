/**
 * @file User model.
 * Sensitive columns (password hash, activation token hash) are excluded by
 * the default scope and from JSON serialisation, so they can never leak in
 * an API response by mistake.
 * @module models/User
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

const SECRET_FIELDS = ['passwordHash', 'activationTokenHash'];

/**
 * Defines the User model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineUser(sequelize) {
  const User = sequelize.define('User', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    email: {
      type: DataTypes.STRING(190), allowNull: false, unique: true, validate: { isEmail: true },
    },
    passwordHash: { type: DataTypes.STRING(100), allowNull: false },
    firstName: { type: DataTypes.STRING(80), allowNull: false },
    lastName: { type: DataTypes.STRING(80), allowNull: false },
    roleId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    /** SHA-256 of the activation token (the clear token is only sent by e-mail). */
    activationTokenHash: { type: DataTypes.STRING(64), allowNull: true },
    activationExpiresAt: { type: DataTypes.DATE, allowNull: true },
    activatedAt: { type: DataTypes.DATE, allowNull: true },
    lastLoginAt: { type: DataTypes.DATE, allowNull: true },
    ...auditColumns(),
  }, {
    tableName: 'users',
    defaultScope: { attributes: { exclude: SECRET_FIELDS } },
    scopes: { withSecrets: { attributes: { include: SECRET_FIELDS } } },
  });

  /**
   * Removes secret fields when the instance is serialised.
   * @returns {object} Plain object safe to send to a client.
   */
  User.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    SECRET_FIELDS.forEach((field) => delete values[field]);
    return values;
  };

  return User;
}

module.exports = { defineUser };
