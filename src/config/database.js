/**
 * @file Sequelize connection factory.
 * @module config/database
 */

const { Sequelize } = require('sequelize');

/**
 * Creates a Sequelize instance from the `db` section of the configuration.
 * MySQL is used in development / production; SQLite (in memory) is used by
 * the automated tests so they run without any external server.
 *
 * @param {object} dbConfig - The `config.db` object.
 * @returns {Sequelize} A configured (not yet authenticated) Sequelize instance.
 */
function createSequelize(dbConfig) {
  const common = {
    logging: dbConfig.logging ? console.log : false,
    define: {
      underscored: true, // snake_case columns: created_at, updated_at...
      timestamps: true,
    },
  };

  if (dbConfig.dialect === 'sqlite') {
    return new Sequelize({ ...common, dialect: 'sqlite', storage: dbConfig.storage });
  }

  return new Sequelize(dbConfig.name, dbConfig.user, dbConfig.password, {
    ...common,
    dialect: dbConfig.dialect,
    host: dbConfig.host,
    port: dbConfig.port,
    pool: { max: 10, min: 0, idle: 10000 },
  });
}

module.exports = { createSequelize };
