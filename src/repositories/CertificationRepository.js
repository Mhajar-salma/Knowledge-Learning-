/**
 * @file Data access for certifications.
 * @module repositories/CertificationRepository
 */

const crypto = require('crypto');
const BaseRepository = require('./BaseRepository');

/** DAO for the `certifications` table. */
class CertificationRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.Certification, ['userId', 'themeId', 'certificateCode', 'obtainedAt']);
    this.Theme = models.Theme;
  }

  /**
   * Creates the certification if it does not exist yet (idempotent).
   * @param {number} userId - User.
   * @param {number} themeId - Theme.
   * @param {object} [options] - Sequelize options.
   * @returns {Promise<Array>} Row and "created" flag.
   */
  findOrCreateCertification(userId, themeId, options = {}) {
    const now = new Date();
    const code = `KL-${now.getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    return this.model.findOrCreate({
      where: { userId, themeId },
      defaults: { certificateCode: code, obtainedAt: now, createdBy: userId, updatedBy: userId },
      ...options,
    });
  }

  /**
   * @param {number} userId - User.
   * @returns {Promise<any[]>} Certifications with theme, newest first.
   */
  findByUser(userId) {
    return this.model.findAll({
      where: { userId },
      include: [{ model: this.Theme, as: 'theme' }],
      order: [['obtainedAt', 'DESC']],
    });
  }
}

module.exports = CertificationRepository;
