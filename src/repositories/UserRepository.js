/**
 * @file Data access for users.
 * @module repositories/UserRepository
 */

const BaseRepository = require('./BaseRepository');

/** DAO for the `users` table. */
class UserRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.User, [
      'email', 'passwordHash', 'firstName', 'lastName', 'roleId', 'isActive',
      'activationTokenHash', 'activationExpiresAt', 'activatedAt', 'lastLoginAt',
    ]);
    this.Role = models.Role;
  }

  /**
   * Finds a user (with role) by id, without secret columns.
   * @param {number} id - User id.
   * @returns {Promise<any|null>} The user.
   */
  findByIdWithRole(id) {
    return this.model.findByPk(id, { include: [{ model: this.Role, as: 'role' }] });
  }

  /**
   * Finds a user by e-mail, INCLUDING the password hash (login only).
   * @param {string} email - Normalised e-mail.
   * @returns {Promise<any|null>} The user.
   */
  findByEmailWithSecrets(email) {
    return this.model.scope('withSecrets').findOne({
      where: { email },
      include: [{ model: this.Role, as: 'role' }],
    });
  }

  /**
   * @param {string} email - Normalised e-mail.
   * @returns {Promise<boolean>} True if the e-mail is already used.
   */
  async emailExists(email) {
    return (await this.model.count({ where: { email } })) > 0;
  }

  /**
   * Finds a user by the SHA-256 hash of an activation token.
   * @param {string} tokenHash - Hex digest.
   * @returns {Promise<any|null>} The user.
   */
  findByActivationTokenHash(tokenHash) {
    return this.model.scope('withSecrets').findOne({ where: { activationTokenHash: tokenHash } });
  }

  /**
   * Lists every user with role, newest first (back office).
   * @returns {Promise<any[]>} Users.
   */
  findAllWithRole() {
    return this.model.findAll({
      include: [{ model: this.Role, as: 'role' }],
      order: [['createdAt', 'DESC']],
    });
  }
}

module.exports = UserRepository;
