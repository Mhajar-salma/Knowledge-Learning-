/**
 * @file Entry point: connects to the database and starts the HTTP server.
 * @module server
 */

const { buildContainer } = require('./container');
const { createApp } = require('./app');

/**
 * Starts the server.
 * @returns {Promise<object>} Running server.
 */
async function start() {
  const container = buildContainer();
  await container.sequelize.authenticate();
  if (container.config.db.dialect === 'sqlite') {
    // Demo mode without MySQL: create the tables and the catalogue on the fly.
    await container.sequelize.sync();
    await require('./database/seed').seed(container);
  }
  const app = createApp(container);
  const { port } = container.config;
  return app.listen(port, () => {
    container.logger.info(`Knowledge Learning API listening on http://localhost:${port}`);
  });
}

if (require.main === module) {
  start().catch((err) => {
    console.error('Unable to start the server:', err);
    process.exit(1);
  });
}

module.exports = { start };
