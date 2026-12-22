/**
 * @file Lesson model: a sheet (text content) with a video, inside a course.
 * @module models/Lesson
 */

const { DataTypes } = require('sequelize');
const { auditColumns } = require('./audit');

/**
 * Defines the Lesson model.
 * @param {Sequelize} sequelize - Connection.
 * @returns {Function} The model.
 */
function defineLesson(sequelize) {
  return sequelize.define('Lesson', {
    id: { type: DataTypes.INTEGER.UNSIGNED, autoIncrement: true, primaryKey: true },
    courseId: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    title: { type: DataTypes.STRING(150), allowNull: false },
    slug: { type: DataTypes.STRING(170), allowNull: false, unique: true },
    position: { type: DataTypes.SMALLINT.UNSIGNED, allowNull: false, defaultValue: 1 },
    content: { type: DataTypes.TEXT, allowNull: false },
    videoUrl: { type: DataTypes.STRING(255), allowNull: true },
    priceCents: {
      type: DataTypes.INTEGER.UNSIGNED, allowNull: false, validate: { min: 0 },
    },
    ...auditColumns(),
  }, { tableName: 'lessons' });
}

module.exports = { defineLesson };
