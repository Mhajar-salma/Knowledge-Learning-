/**
 * @file Generic data access object (DAO). Repositories are the ONLY classes
 * allowed to talk to the Sequelize models: services receive repositories by
 * dependency injection and never build queries themselves.
 *
 * All queries go through Sequelize, which always uses bound parameters:
 * values are never concatenated into SQL strings (protection against SQL
 * injection).
 * @module repositories/BaseRepository
 */

/**
 * Base class providing CRUD operations and audit-column handling.
 */
class BaseRepository {
  /**
   * @param {Function} model - Sequelize model handled by this repository.
   * @param {string[]} writableFields - Whitelist of attributes a caller may set
   *   (protection against mass assignment: e.g. `roleId` cannot be injected).
   */
  constructor(model, writableFields) {
    if (!model) throw new Error('A model is required');
    this.model = model;
    this.writableFields = writableFields;
  }

  /**
   * Keeps only whitelisted attributes.
   * @param {object} data - Raw data.
   * @returns {object} Filtered data.
   * @protected
   */
  pick(data = {}) {
    return this.writableFields.reduce((acc, key) => {
      if (Object.prototype.hasOwnProperty.call(data, key)) acc[key] = data[key];
      return acc;
    }, {});
  }

  /**
   * Finds a row by primary key.
   * @param {number} id - Primary key.
   * @param {object} [options] - Extra Sequelize options (include, transaction...).
   * @returns {Promise<any|null>} The instance or null.
   */
  findById(id, options = {}) {
    return this.model.findByPk(id, options);
  }

  /**
   * Lists rows.
   * @param {object} [options] - Sequelize `findAll` options.
   * @returns {Promise<any[]>} Instances.
   */
  findAll(options = {}) {
    return this.model.findAll(options);
  }

  /**
   * Inserts a row and fills `created_by` / `updated_by`.
   * @param {object} data - Attributes (filtered by the whitelist).
   * @param {number|null} [actorId] - Id of the user performing the action.
   * @param {object} [options] - Sequelize options (transaction...).
   * @returns {Promise<any>} Created instance.
   */
  create(data, actorId = null, options = {}) {
    return this.model.create(
      { ...this.pick(data), createdBy: actorId, updatedBy: actorId },
      options,
    );
  }

  /**
   * Updates a row and fills `updated_by`.
   * @param {number} id - Primary key.
   * @param {object} data - Attributes to change (filtered by the whitelist).
   * @param {number|null} [actorId] - Id of the user performing the action.
   * @param {object} [options] - Sequelize options.
   * @returns {Promise<any|null>} Updated instance, or null if not found.
   */
  async update(id, data, actorId = null, options = {}) {
    const instance = await this.model.findByPk(id, options);
    if (!instance) return null;
    await instance.update({ ...this.pick(data), updatedBy: actorId }, options);
    return instance;
  }

  /**
   * Deletes a row.
   * @param {number} id - Primary key.
   * @param {object} [options] - Sequelize options.
   * @returns {Promise<boolean>} True if a row was deleted.
   */
  async delete(id, options = {}) {
    const count = await this.model.destroy({ where: { id }, ...options });
    return count > 0;
  }

  /**
   * Counts rows.
   * @param {object} [where] - Filter.
   * @returns {Promise<number>} Number of rows.
   */
  count(where = {}) {
    return this.model.count({ where });
  }
}

module.exports = BaseRepository;
