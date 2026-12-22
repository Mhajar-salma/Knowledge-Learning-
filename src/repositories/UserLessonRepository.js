/**
 * @file Data access for lesson access rights and lesson validations.
 * @module repositories/UserLessonRepository
 */

const { Op } = require('sequelize');
const BaseRepository = require('./BaseRepository');

/** DAO for the `user_lessons` table. */
class UserLessonRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.UserLesson, ['userId', 'lessonId', 'orderId', 'validatedAt']);
    this.Lesson = models.Lesson;
    this.Course = models.Course;
    this.Theme = models.Theme;
  }

  /**
   * @param {number} userId - User.
   * @param {number} lessonId - Lesson.
   * @param {object} [options] - Sequelize options.
   * @returns {Promise<any|null>} Access row.
   */
  findAccess(userId, lessonId, options = {}) {
    return this.model.findOne({ where: { userId, lessonId }, ...options });
  }

  /**
   * Grants access to several lessons; lessons already owned are left untouched
   * (idempotent, so a payment confirmed twice never creates duplicates).
   * @param {number} userId - Buyer.
   * @param {number[]} lessonIds - Lessons to unlock.
   * @param {number} orderId - Paid order.
   * @param {object} [options] - Sequelize options (transaction).
   * @returns {Promise<number>} Number of newly granted lessons.
   */
  async grantAccess(userId, lessonIds, orderId, options = {}) {
    let granted = 0;
    // Sequential on purpose: each findOrCreate must see the previous ones in the transaction.
    // eslint-disable-next-line no-restricted-syntax
    for (const lessonId of lessonIds) {
      // eslint-disable-next-line no-await-in-loop
      const [, created] = await this.model.findOrCreate({
        where: { userId, lessonId },
        defaults: { orderId, createdBy: userId, updatedBy: userId },
        ...options,
      });
      if (created) granted += 1;
    }
    return granted;
  }

  /**
   * Lists the lesson ids a user already owns among a given set.
   * @param {number} userId - User.
   * @param {number[]} lessonIds - Candidate lessons.
   * @returns {Promise<number[]>} Owned lesson ids.
   */
  async findOwnedLessonIds(userId, lessonIds) {
    if (!lessonIds.length) return [];
    const rows = await this.model.findAll({
      attributes: ['lessonId'], where: { userId, lessonId: { [Op.in]: lessonIds } },
    });
    return rows.map((r) => r.lessonId);
  }

  /**
   * Counts how many of the given lessons the user has validated.
   * @param {number} userId - User.
   * @param {number[]} lessonIds - Lessons.
   * @param {object} [options] - Sequelize options.
   * @returns {Promise<number>} Count.
   */
  countValidated(userId, lessonIds, options = {}) {
    if (!lessonIds.length) return Promise.resolve(0);
    return this.model.count({
      where: { userId, lessonId: { [Op.in]: lessonIds }, validatedAt: { [Op.ne]: null } },
      ...options,
    });
  }

  /**
   * Returns every access of a user with lesson, course and theme.
   * @param {number} userId - User.
   * @returns {Promise<any[]>} Accesses.
   */
  findByUserDetailed(userId) {
    return this.model.findAll({
      where: { userId },
      include: [{
        model: this.Lesson,
        as: 'lesson',
        attributes: { exclude: ['content'] },
        include: [{ model: this.Course, as: 'course', include: [{ model: this.Theme, as: 'theme' }] }],
      }],
      order: [['lessonId', 'ASC']],
    });
  }
}

module.exports = UserLessonRepository;
