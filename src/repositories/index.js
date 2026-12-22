/**
 * @file Builds every repository (data access component).
 * @module repositories
 */

const RoleRepository = require('./RoleRepository');
const UserRepository = require('./UserRepository');
const ThemeRepository = require('./ThemeRepository');
const CourseRepository = require('./CourseRepository');
const LessonRepository = require('./LessonRepository');
const OrderRepository = require('./OrderRepository');
const UserLessonRepository = require('./UserLessonRepository');
const CourseValidationRepository = require('./CourseValidationRepository');
const CertificationRepository = require('./CertificationRepository');

/**
 * @param {object} models - Models map from `initModels`.
 * @returns {object} Repositories map.
 */
function createRepositories(models) {
  return {
    roleRepository: new RoleRepository(models),
    userRepository: new UserRepository(models),
    themeRepository: new ThemeRepository(models),
    courseRepository: new CourseRepository(models),
    lessonRepository: new LessonRepository(models),
    orderRepository: new OrderRepository(models),
    userLessonRepository: new UserLessonRepository(models),
    courseValidationRepository: new CourseValidationRepository(models),
    certificationRepository: new CertificationRepository(models),
  };
}

module.exports = {
  createRepositories,
  RoleRepository,
  UserRepository,
  ThemeRepository,
  CourseRepository,
  LessonRepository,
  OrderRepository,
  UserLessonRepository,
  CourseValidationRepository,
  CertificationRepository,
};
