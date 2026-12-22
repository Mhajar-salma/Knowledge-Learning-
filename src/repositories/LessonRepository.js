/**
 * @file Data access for lessons.
 * @module repositories/LessonRepository
 */

const BaseRepository = require('./BaseRepository');

/** DAO for the `lessons` table. */
class LessonRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.Lesson, ['courseId', 'title', 'slug', 'position', 'content', 'videoUrl', 'priceCents']);
    this.Course = models.Course;
    this.Theme = models.Theme;
  }

  /**
   * Finds a lesson with its course and theme.
   * @param {number} id - Lesson id.
   * @param {object} [options] - Sequelize options.
   * @returns {Promise<any|null>} The lesson.
   */
  findWithCourse(id, options = {}) {
    return this.model.findByPk(id, {
      include: [{ model: this.Course, as: 'course', include: [{ model: this.Theme, as: 'theme' }] }],
      ...options,
    });
  }
}

module.exports = LessonRepository;
