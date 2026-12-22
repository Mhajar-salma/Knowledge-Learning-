/**
 * @file Data access for courses ("cursus").
 * @module repositories/CourseRepository
 */

const BaseRepository = require('./BaseRepository');

/** DAO for the `courses` table. */
class CourseRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.Course, ['themeId', 'title', 'slug', 'description', 'priceCents']);
    this.Lesson = models.Lesson;
    this.Theme = models.Theme;
  }

  /**
   * Finds a course with its theme and its lessons (content excluded).
   * @param {number} id - Course id.
   * @returns {Promise<any|null>} The course.
   */
  findWithLessons(id) {
    return this.model.findByPk(id, {
      include: [
        { model: this.Theme, as: 'theme' },
        { model: this.Lesson, as: 'lessons', attributes: { exclude: ['content', 'videoUrl'] } },
      ],
      order: [[{ model: this.Lesson, as: 'lessons' }, 'position', 'ASC']],
    });
  }

  /**
   * @param {number} courseId - Course id.
   * @param {object} [options] - Sequelize options (transaction).
   * @returns {Promise<number[]>} Ids of the course lessons.
   */
  async findLessonIds(courseId, options = {}) {
    const lessons = await this.Lesson.findAll({ attributes: ['id'], where: { courseId }, ...options });
    return lessons.map((l) => l.id);
  }
}

module.exports = CourseRepository;
