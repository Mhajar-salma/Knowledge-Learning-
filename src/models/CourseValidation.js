/**
 * @file CourseValidation model: created automatically when a user has
 * validated every lesson of a course.
 * @module models/CourseValidation
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/**
 * Defines the CourseValidation model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineCourseValidation(sequelize) {
  return sequelize.define('CourseValidation', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    userId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    courseId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    validatedAt: { type: DataTypes.DATE, allowNull: false },
    ...auditColumns(),
  }, {
    tableName: 'course_validations',
    indexes: [{ unique: true, fields: ['user_id', 'course_id'] }],
  });
}

module.exports = { defineCourseValidation };
