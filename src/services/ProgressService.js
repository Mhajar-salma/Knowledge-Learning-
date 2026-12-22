/**
 * @file Learning progress: lesson validation, automatic course validation
 * and "Knowledge Learning" certification per theme.
 * @module services/ProgressService
 */

const HttpError = require('../utils/HttpError');
const { parseId } = require('../validators/common');

/** Progress and certification rules. */
class ProgressService {
  /**
   * @param {object} deps - Dependencies.
   * @param {Sequelize} deps.sequelize - Connection.
   * @param {object} deps.lessonRepository - Lessons DAO.
   * @param {object} deps.courseRepository - Courses DAO.
   * @param {object} deps.themeRepository - Themes DAO.
   * @param {object} deps.userLessonRepository - Access / validation DAO.
   * @param {object} deps.courseValidationRepository - Course validations DAO.
   * @param {object} deps.certificationRepository - Certifications DAO.
   */
  constructor({
    sequelize, lessonRepository, courseRepository, themeRepository,
    userLessonRepository, courseValidationRepository, certificationRepository,
  }) {
    this.sequelize = sequelize;
    this.lessons = lessonRepository;
    this.courses = courseRepository;
    this.themes = themeRepository;
    this.accesses = userLessonRepository;
    this.courseValidations = courseValidationRepository;
    this.certifications = certificationRepository;
  }

  /**
   * Validates a lesson for the user. Algorithm:
   *  1. the user must own the lesson;
   *  2. mark the lesson as validated (only once);
   *  3. if every lesson of its course is validated -> validate the course;
   *  4. if every lesson of its theme is validated -> issue the certification.
   * Everything runs in a single transaction.
   * @param {object} user - Current user.
   * @param {*} rawLessonId - Lesson id.
   * @returns {Promise<{lessonId: number, courseValidated: boolean, certificationObtained: boolean, certification: (object|null)}>} Result.
   */
  async validateLesson(user, rawLessonId) {
    const lessonId = parseId(rawLessonId);
    if (!lessonId) throw HttpError.badRequest('Identifiant de leçon invalide.');

    return this.sequelize.transaction(async (transaction) => {
      const opts = { transaction };
      const lesson = await this.lessons.findWithCourse(lessonId, opts);
      if (!lesson) throw HttpError.notFound('Leçon introuvable.');
      const access = await this.accesses.findAccess(user.id, lessonId, opts);
      if (!access) throw HttpError.forbidden('Vous devez acheter cette leçon pour la valider.');

      if (!access.validatedAt) {
        await access.update({ validatedAt: new Date(), updatedBy: user.id }, opts);
      }

      // Step 3: course
      const courseLessonIds = await this.courses.findLessonIds(lesson.courseId, opts);
      const courseDone = (await this.accesses.countValidated(user.id, courseLessonIds, opts))
        === courseLessonIds.length;
      if (courseDone) {
        await this.courseValidations.findOrCreateValidation(user.id, lesson.courseId, opts);
      }

      // Step 4: theme certification
      let certification = null;
      const themeId = lesson.course.themeId;
      const themeLessonIds = await this.themes.findLessonIds(themeId, opts);
      const themeDone = courseDone
        && (await this.accesses.countValidated(user.id, themeLessonIds, opts)) === themeLessonIds.length;
      if (themeDone) {
        [certification] = await this.certifications.findOrCreateCertification(user.id, themeId, opts);
      }

      return {
        lessonId,
        courseValidated: courseDone,
        certificationObtained: Boolean(certification),
        certification,
      };
    });
  }

  /**
   * Data for the "my certifications" page.
   * @param {object} user - Current user.
   * @returns {Promise<{certifications: object[], validatedCourses: object[]}>} Summary.
   */
  async getCertifications(user) {
    const [certifications, validatedCourses] = await Promise.all([
      this.certifications.findByUser(user.id),
      this.courseValidations.findByUser(user.id),
    ]);
    return { certifications, validatedCourses };
  }

  /**
   * Lessons owned by the user, grouped by course ("my learning" page).
   * @param {object} user - Current user.
   * @returns {Promise<object[]>} Courses with owned lessons.
   */
  async getMyLearning(user) {
    const rows = await this.accesses.findByUserDetailed(user.id);
    const byCourse = new Map();
    rows.forEach((row) => {
      const { course } = row.lesson;
      if (!byCourse.has(course.id)) {
        byCourse.set(course.id, {
          id: course.id, title: course.title, theme: course.theme.name, lessons: [],
        });
      }
      byCourse.get(course.id).lessons.push({
        id: row.lesson.id, title: row.lesson.title, position: row.lesson.position, validated: Boolean(row.validatedAt),
      });
    });
    return [...byCourse.values()];
  }
}

module.exports = ProgressService;
