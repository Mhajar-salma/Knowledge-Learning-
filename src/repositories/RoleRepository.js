/**
 * @file Data access for roles.
 * @module repositories/RoleRepository
 */

const BaseRepository = require('./BaseRepository');

/** DAO for the `roles` table. */
class RoleRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.Role, ['name', 'label']);
  }

  /**
   * @param {string} name - Role name ("admin", "client"...).
   * @returns {Promise<any|null>} The role.
   */
  findByName(name) {
    return this.model.findOne({ where: { name } });
  }
}

module.exports = RoleRepository;
