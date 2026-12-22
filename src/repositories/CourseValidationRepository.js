/**
 * @file Data access for course validations.
 * @module repositories/CourseValidationRepository
 */

const BaseRepository = require('./BaseRepository');

/** DAO for the `course_validations` table. */
class CourseValidationRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.CourseValidation, ['userId', 'courseId', 'validatedAt']);
    this.Course = models.Course;
    this.Theme = models.Theme;
  }

  /**
   * Creates the validation if it does not exist yet (idempotent).
   * @param {number} userId - User.
   * @param {number} courseId - Course.
   * @param {object} [options] - Sequelize options.
   * @returns {Promise<Array>} Row and "created" flag.
   */
  findOrCreateValidation(userId, courseId, options = {}) {
    return this.model.findOrCreate({
      where: { userId, courseId },
      defaults: { validatedAt: new Date(), createdBy: userId, updatedBy: userId },
      ...options,
    });
  }

  /**
   * @param {number} userId - User.
   * @returns {Promise<any[]>} Validated courses with theme.
   */
  findByUser(userId) {
    return this.model.findAll({
      where: { userId },
      include: [{ model: this.Course, as: 'course', include: [{ model: this.Theme, as: 'theme' }] }],
      order: [['validatedAt', 'DESC']],
    });
  }
}

module.exports = CourseValidationRepository;
