/**
 * @file Data access for themes.
 * @module repositories/ThemeRepository
 */

const BaseRepository = require('./BaseRepository');

/** DAO for the `themes` table. */
class ThemeRepository extends BaseRepository {
  /** @param {object} models - Models map. */
  constructor(models) {
    super(models.Theme, ['name', 'slug', 'description']);
    this.Course = models.Course;
    this.Lesson = models.Lesson;
  }

  /**
   * Returns the full catalogue tree (themes > courses > lessons), without
   * the lesson content (which is reserved to buyers).
   * @returns {Promise<any[]>} Themes.
   */
  findCatalog() {
    return this.model.findAll({
      include: [{
        model: this.Course,
        as: 'courses',
        include: [{ model: this.Lesson, as: 'lessons', attributes: { exclude: ['content', 'videoUrl'] } }],
      }],
      order: [['id', 'ASC'], [{ model: this.Course, as: 'courses' }, 'id', 'ASC'],
        [{ model: this.Course, as: 'courses' }, { model: this.Lesson, as: 'lessons' }, 'position', 'ASC']],
    });
  }

  /**
   * Returns the ids of every lesson that belongs to a theme.
   * @param {number} themeId - Theme id.
   * @param {object} [options] - Sequelize options (transaction).
   * @returns {Promise<number[]>} Lesson ids.
   */
  async findLessonIds(themeId, options = {}) {
    const lessons = await this.Lesson.findAll({
      attributes: ['id'],
      include: [{ model: this.Course, as: 'course', attributes: [], where: { themeId } }],
      ...options,
    });
    return lessons.map((l) => l.id);
  }
}

module.exports = ThemeRepository;
