/**
 * @file Creates / updates the tables from the models (`npm run db:sync`).
 * Use `--force` to drop and recreate every table (data loss!).
 * @module database/sync
 */

const { buildContainer } = require('../container');

const c = buildContainer();
const force = process.argv.includes('--force');
c.sequelize.sync({ force })
  .then(() => { console.log(`Database synchronised${force ? ' (force)' : ''}.`); return c.sequelize.close(); })
  .catch((err) => { console.error(err); process.exit(1); });
