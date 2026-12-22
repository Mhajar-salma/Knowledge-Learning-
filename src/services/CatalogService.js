/**
 * @file Read access to the catalogue (themes, courses, lessons) with the
 * access-right checks on lesson content.
 * @module services/CatalogService
 */

const HttpError = require('../utils/HttpError');
const { parseId } = require('../validators/common');
const { ROLES } = require('../models');

/**
 * @param {object|null} user - User or null.
 * @returns {boolean} True for staff roles that can read every lesson.
 */
function isStaff(user) {
  return Boolean(user && user.role && [ROLES.ADMIN, ROLES.EDITOR].includes(user.role.name));
}

/** Catalogue browsing. */
class CatalogService {
  /**
   * @param {object} deps - Dependencies.
   * @param {object} deps.themeRepository - Themes DAO.
   * @param {object} deps.courseRepository - Courses DAO.
   * @param {object} deps.lessonRepository - Lessons DAO.
   * @param {object} deps.userLessonRepository - Access rights DAO.
   * @param {object} deps.courseValidationRepository - Course validations DAO.
   */
  constructor({
    themeRepository, courseRepository, lessonRepository, userLessonRepository, courseValidationRepository,
  }) {
    this.themes = themeRepository;
    this.courses = courseRepository;
    this.lessons = lessonRepository;
    this.accesses = userLessonRepository;
    this.courseValidations = courseValidationRepository;
  }

  /** @returns {Promise<object[]>} Full public catalogue. */
  listCatalog() {
    return this.themes.findCatalog();
  }

  /**
   * Course page: course, theme, lessons, and for a logged-in user which
   * lessons are owned / validated.
   * @param {*} rawId - Course id.
   * @param {object|null} user - Current user (optional).
   * @returns {Promise<object>} Course view model.
   */
  async getCourse(rawId, user) {
    const id = parseId(rawId);
    const course = id && await this.courses.findWithLessons(id);
    if (!course) throw HttpError.notFound('Cursus introuvable.');
    const data = course.toJSON();
    let accessMap = new Map();
    let courseValidated = false;
    if (user) {
      const rows = await this.accesses.findAll({
        where: { userId: user.id, lessonId: data.lessons.map((l) => l.id) },
      });
      accessMap = new Map(rows.map((r) => [r.lessonId, r]));
      courseValidated = (await this.courseValidations.count({ userId: user.id, courseId: course.id })) > 0;
    }
    data.lessons = data.lessons.map((lesson) => {
      const access = accessMap.get(lesson.id);
      return {
        ...lesson,
        owned: Boolean(access) || isStaff(user),
        validated: Boolean(access && access.validatedAt),
      };
    });
    data.ownedAll = data.lessons.length > 0 && data.lessons.every((l) => l.owned);
    data.validated = courseValidated;
    return data;
  }

  /**
   * Lesson page: content is only returned to buyers (or staff).
   * @param {*} rawId - Lesson id.
   * @param {object} user - Current user (required).
   * @returns {Promise<object>} Lesson with content and validation status.
   * @throws {HttpError} 403 if the user has not bought the lesson.
   */
  async getLesson(rawId, user) {
    const id = parseId(rawId);
    const lesson = id && await this.lessons.findWithCourse(id);
    if (!lesson) throw HttpError.notFound('Leçon introuvable.');
    const access = await this.accesses.findAccess(user.id, lesson.id);
    if (!access && !isStaff(user)) {
      throw HttpError.forbidden('Achetez cette leçon ou son cursus pour y accéder.');
    }
    return {
      ...lesson.toJSON(),
      owned: Boolean(access),
      validated: Boolean(access && access.validatedAt),
      validatedAt: access ? access.validatedAt : null,
    };
  }
}

module.exports = CatalogService;
module.exports.isStaff = isStaff;
