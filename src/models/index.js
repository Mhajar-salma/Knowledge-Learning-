/**
 * @file Registers every model and their associations.
 * @module models
 */

const { defineRole, ROLES } = require('./Role');
const { defineUser } = require('./User');
const { defineTheme } = require('./Theme');
const { defineCourse } = require('./Course');
const { defineLesson } = require('./Lesson');
const { defineOrder, ORDER_STATUS } = require('./Order');
const { defineOrderItem, ITEM_TYPE } = require('./OrderItem');
const { defineUserLesson } = require('./UserLesson');
const { defineCourseValidation } = require('./CourseValidation');
const { defineCertification } = require('./Certification');

/**
 * Defines all models on a connection and wires the relations.
 * @param {Sequelize} sequelize - Connection.
 * @returns {object} Map of model name to model class.
 */
function initModels(sequelize) {
  const Role = defineRole(sequelize);
  const User = defineUser(sequelize);
  const Theme = defineTheme(sequelize);
  const Course = defineCourse(sequelize);
  const Lesson = defineLesson(sequelize);
  const Order = defineOrder(sequelize);
  const OrderItem = defineOrderItem(sequelize);
  const UserLesson = defineUserLesson(sequelize);
  const CourseValidation = defineCourseValidation(sequelize);
  const Certification = defineCertification(sequelize);

  const restrict = { onDelete: 'RESTRICT', onUpdate: 'CASCADE' };
  const cascade = { onDelete: 'CASCADE', onUpdate: 'CASCADE' };

  Role.hasMany(User, { foreignKey: 'roleId', as: 'users', ...restrict });
  User.belongsTo(Role, { foreignKey: 'roleId', as: 'role', ...restrict });

  Theme.hasMany(Course, { foreignKey: 'themeId', as: 'courses', ...restrict });
  Course.belongsTo(Theme, { foreignKey: 'themeId', as: 'theme', ...restrict });

  Course.hasMany(Lesson, { foreignKey: 'courseId', as: 'lessons', ...restrict });
  Lesson.belongsTo(Course, { foreignKey: 'courseId', as: 'course', ...restrict });

  User.hasMany(Order, { foreignKey: 'userId', as: 'orders', ...cascade });
  Order.belongsTo(User, { foreignKey: 'userId', as: 'user', ...cascade });

  Order.hasMany(OrderItem, { foreignKey: 'orderId', as: 'items', ...cascade });
  OrderItem.belongsTo(Order, { foreignKey: 'orderId', as: 'order', ...cascade });
  OrderItem.belongsTo(Course, { foreignKey: 'courseId', as: 'course', onDelete: 'SET NULL' });
  OrderItem.belongsTo(Lesson, { foreignKey: 'lessonId', as: 'lesson', onDelete: 'SET NULL' });

  User.hasMany(UserLesson, { foreignKey: 'userId', as: 'lessonAccesses', ...cascade });
  UserLesson.belongsTo(User, { foreignKey: 'userId', as: 'user', ...cascade });
  Lesson.hasMany(UserLesson, { foreignKey: 'lessonId', as: 'accesses', ...cascade });
  UserLesson.belongsTo(Lesson, { foreignKey: 'lessonId', as: 'lesson', ...cascade });
  UserLesson.belongsTo(Order, { foreignKey: 'orderId', as: 'order', onDelete: 'SET NULL' });

  User.hasMany(CourseValidation, { foreignKey: 'userId', as: 'courseValidations', ...cascade });
  CourseValidation.belongsTo(User, { foreignKey: 'userId', as: 'user', ...cascade });
  CourseValidation.belongsTo(Course, { foreignKey: 'courseId', as: 'course', ...cascade });

  User.hasMany(Certification, { foreignKey: 'userId', as: 'certifications', ...cascade });
  Certification.belongsTo(User, { foreignKey: 'userId', as: 'user', ...cascade });
  Certification.belongsTo(Theme, { foreignKey: 'themeId', as: 'theme', ...cascade });

  // Audit relations: created_by / updated_by point to the acting user.
  [Role, User, Theme, Course, Lesson, Order, OrderItem, UserLesson, CourseValidation, Certification]
    .forEach((Model) => {
      Model.belongsTo(User, { foreignKey: 'createdBy', as: 'creator', constraints: false });
      Model.belongsTo(User, { foreignKey: 'updatedBy', as: 'updater', constraints: false });
    });

  return {
    Role, User, Theme, Course, Lesson, Order, OrderItem, UserLesson, CourseValidation, Certification,
  };
}

module.exports = { initModels, ROLES, ORDER_STATUS, ITEM_TYPE };
