/**
 * @file Back-office operations (admin role only): users, catalogue content
 * and purchases.
 * @module services/AdminService
 */

const HttpError = require('../utils/HttpError');
const slugify = require('../utils/slugify');
const {
  parseId, requiredString, parsePriceCents,
} = require('../validators/common');
const { ORDER_STATUS } = require('../models');

/** Back-office business logic. */
class AdminService {
  /**
   * @param {object} deps - Repositories.
   */
  constructor({
    userRepository, roleRepository, themeRepository, courseRepository,
    lessonRepository, orderRepository, userLessonRepository,
  }) {
    this.users = userRepository;
    this.roles = roleRepository;
    this.themes = themeRepository;
    this.courses = courseRepository;
    this.lessons = lessonRepository;
    this.orders = orderRepository;
    this.accesses = userLessonRepository;
  }

  // ---------------------------------------------------------------- users

  /** @returns {Promise<object[]>} Every user with role. */
  listUsers() { return this.users.findAllWithRole(); }

  /** @returns {Promise<object[]>} Every role. */
  listRoles() { return this.roles.findAll({ order: [['id', 'ASC']] }); }

  /**
   * Changes the role and/or activation of a user.
   * @param {object} actor - Admin performing the action.
   * @param {*} rawId - Target user id.
   * @param {{role: (string|undefined), isActive: (boolean|undefined)}} input - Changes.
   * @returns {Promise<object>} Updated user.
   */
  async updateUser(actor, rawId, input = {}) {
    const id = parseId(rawId);
    const user = id && await this.users.findById(id);
    if (!user) throw HttpError.notFound('Utilisateur introuvable.');
    if (user.id === actor.id) {
      throw HttpError.badRequest('Vous ne pouvez pas modifier votre propre rôle ou statut.');
    }
    const changes = {};
    if (input.role !== undefined) {
      const role = typeof input.role === 'string' && await this.roles.findByName(input.role);
      if (!role) throw HttpError.badRequest('Rôle inconnu.');
      changes.roleId = role.id;
    }
    if (input.isActive !== undefined) {
      if (typeof input.isActive !== 'boolean') throw HttpError.badRequest('isActive doit être un booléen.');
      changes.isActive = input.isActive;
      if (input.isActive) {
        changes.activatedAt = user.activatedAt || new Date();
        changes.activationTokenHash = null;
      }
    }
    await this.users.update(user.id, changes, actor.id);
    return this.users.findByIdWithRole(user.id);
  }

  /**
   * Deletes a user who has never paid anything (paid history must be kept).
   * @param {object} actor - Admin.
   * @param {*} rawId - User id.
   * @returns {Promise<void>}
   */
  async deleteUser(actor, rawId) {
    const id = parseId(rawId);
    if (!id) throw HttpError.badRequest('Identifiant invalide.');
    if (id === actor.id) throw HttpError.badRequest('Vous ne pouvez pas supprimer votre propre compte.');
    if (await this.orders.count({ userId: id, status: ORDER_STATUS.PAID })) {
      throw HttpError.conflict('Cet utilisateur a des achats payés : désactivez-le plutôt.');
    }
    if (!await this.users.delete(id)) throw HttpError.notFound('Utilisateur introuvable.');
  }

  // ---------------------------------------------------------------- content

  /**
   * Validates theme input.
   * @param {object} input - Raw body.
   * @returns {object} Clean data.
   * @private
   */
  static themeData(input) {
    const name = requiredString(input.name, 100);
    if (!name) throw HttpError.badRequest('Nom du thème obligatoire (100 caractères max).');
    return { name, slug: slugify(name), description: typeof input.description === 'string' ? input.description.slice(0, 2000) : null };
  }

  /**
   * Validates course input.
   * @param {object} input - Raw body.
   * @returns {Promise<object>} Clean data.
   * @private
   */
  async courseData(input) {
    const title = requiredString(input.title, 150);
    const themeId = parseId(input.themeId);
    const priceCents = parsePriceCents(input.priceCents);
    if (!title || !themeId || priceCents === null) {
      throw HttpError.badRequest('Titre, thème et prix (en centimes) sont obligatoires.');
    }
    if (!await this.themes.findById(themeId)) throw HttpError.badRequest('Thème inconnu.');
    return {
      title, themeId, priceCents, slug: slugify(`${title}-${themeId}`),
      description: typeof input.description === 'string' ? input.description.slice(0, 2000) : null,
    };
  }

  /**
   * Validates lesson input.
   * @param {object} input - Raw body.
   * @returns {Promise<object>} Clean data.
   * @private
   */
  async lessonData(input) {
    const title = requiredString(input.title, 150);
    const courseId = parseId(input.courseId);
    const priceCents = parsePriceCents(input.priceCents);
    const content = requiredString(input.content, 50000);
    const position = parseId(input.position) || 1;
    if (!title || !courseId || priceCents === null || !content) {
      throw HttpError.badRequest('Titre, cursus, prix (en centimes) et contenu sont obligatoires.');
    }
    if (!await this.courses.findById(courseId)) throw HttpError.badRequest('Cursus inconnu.');
    const videoUrl = typeof input.videoUrl === 'string' && /^https:\/\/\S+$/.test(input.videoUrl) ? input.videoUrl : null;
    return {
      title, courseId, priceCents, content, position, videoUrl, slug: slugify(`${title}-${courseId}-${position}`),
    };
  }

  /** @param {object} actor @param {object} input @returns {Promise<object>} Theme */
  async createTheme(actor, input) { return this.themes.create(AdminService.themeData(input), actor.id); }

  /** @param {object} actor @param {*} id @param {object} input @returns {Promise<object>} Theme */
  async updateTheme(actor, id, input) {
    const theme = await this.themes.update(parseId(id), AdminService.themeData(input), actor.id);
    if (!theme) throw HttpError.notFound('Thème introuvable.');
    return theme;
  }

  /** @param {*} rawId @returns {Promise<void>} Deletes an empty theme. */
  async deleteTheme(rawId) {
    const id = parseId(rawId);
    if (await this.courses.count({ themeId: id })) throw HttpError.conflict('Supprimez d\'abord les cursus de ce thème.');
    if (!id || !await this.themes.delete(id)) throw HttpError.notFound('Thème introuvable.');
  }

  /** @param {object} actor @param {object} input @returns {Promise<object>} Course */
  async createCourse(actor, input) { return this.courses.create(await this.courseData(input), actor.id); }

  /** @param {object} actor @param {*} id @param {object} input @returns {Promise<object>} Course */
  async updateCourse(actor, id, input) {
    const course = await this.courses.update(parseId(id), await this.courseData(input), actor.id);
    if (!course) throw HttpError.notFound('Cursus introuvable.');
    return course;
  }

  /** @param {*} rawId @returns {Promise<void>} Deletes a course without lessons. */
  async deleteCourse(rawId) {
    const id = parseId(rawId);
    if (await this.lessons.count({ courseId: id })) throw HttpError.conflict('Supprimez d\'abord les leçons de ce cursus.');
    if (!id || !await this.courses.delete(id)) throw HttpError.notFound('Cursus introuvable.');
  }

  /** @returns {Promise<object[]>} Every lesson (with content) for the editor. */
  listLessons() { return this.lessons.findAll({ order: [['courseId', 'ASC'], ['position', 'ASC']] }); }

  /** @param {object} actor @param {object} input @returns {Promise<object>} Lesson */
  async createLesson(actor, input) { return this.lessons.create(await this.lessonData(input), actor.id); }

  /** @param {object} actor @param {*} id @param {object} input @returns {Promise<object>} Lesson */
  async updateLesson(actor, id, input) {
    const lesson = await this.lessons.update(parseId(id), await this.lessonData(input), actor.id);
    if (!lesson) throw HttpError.notFound('Leçon introuvable.');
    return lesson;
  }

  /** @param {*} rawId @returns {Promise<void>} Deletes a lesson nobody bought. */
  async deleteLesson(rawId) {
    const id = parseId(rawId);
    if (await this.accesses.count({ lessonId: id })) throw HttpError.conflict('Cette leçon a été achetée : suppression impossible.');
    if (!id || !await this.lessons.delete(id)) throw HttpError.notFound('Leçon introuvable.');
  }

  // ---------------------------------------------------------------- purchases

  /** @returns {Promise<object[]>} Every order with buyer and items. */
  listOrders() { return this.orders.findAllDetailed(); }
}

module.exports = AdminService;
