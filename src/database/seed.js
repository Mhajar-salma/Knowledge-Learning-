/**
 * @file Seeds roles, the administrator account, a demo client and the beta
 * catalogue. Idempotent: running it twice does not duplicate anything.
 * Usage: `npm run db:seed`
 * @module database/seed
 */

const bcrypt = require('bcrypt');
const slugify = require('../utils/slugify');
const { ROLES } = require('../models');
const { CATALOG, LOREM } = require('./catalog');

/**
 * @param {object} c - Dependency container.
 * @returns {Promise<void>}
 */
async function seed(c) {
  const {
    Role, User, Theme, Course, Lesson,
  } = c.models;
  const { config } = c;

  const roles = {};
  // eslint-disable-next-line no-restricted-syntax
  for (const [name, label] of [[ROLES.ADMIN, 'Administrateur'], [ROLES.CLIENT, 'Client'], [ROLES.EDITOR, 'Éditeur de contenu']]) {
    // eslint-disable-next-line no-await-in-loop
    [roles[name]] = await Role.findOrCreate({ where: { name }, defaults: { label } });
  }

  const rounds = config.security.bcryptRounds;
  const [admin] = await User.findOrCreate({
    where: { email: config.admin.email },
    defaults: {
      passwordHash: await bcrypt.hash(config.admin.password, rounds),
      firstName: 'Admin',
      lastName: 'Knowledge',
      roleId: roles.admin.id,
      isActive: true,
      activatedAt: new Date(),
    },
  });

  await User.findOrCreate({
    where: { email: 'client@knowledge-learning.test' },
    defaults: {
      passwordHash: await bcrypt.hash('Client!2026secure', rounds),
      firstName: 'Camille',
      lastName: 'Demo',
      roleId: roles.client.id,
      isActive: true,
      activatedAt: new Date(),
      createdBy: admin.id,
      updatedBy: admin.id,
    },
  });

  const audit = { createdBy: admin.id, updatedBy: admin.id };
  // eslint-disable-next-line no-restricted-syntax
  for (const t of CATALOG) {
    // eslint-disable-next-line no-await-in-loop
    const [theme] = await Theme.findOrCreate({
      where: { slug: slugify(t.name) }, defaults: { name: t.name, description: t.description, ...audit },
    });
    // eslint-disable-next-line no-restricted-syntax
    for (const co of t.courses) {
      // eslint-disable-next-line no-await-in-loop
      const [course] = await Course.findOrCreate({
        where: { slug: slugify(co.title) },
        defaults: {
          themeId: theme.id, title: co.title, priceCents: co.price, description: `${co.title} - ${t.description}`, ...audit,
        },
      });
      // eslint-disable-next-line no-restricted-syntax
      for (const [i, le] of co.lessons.entries()) {
        // eslint-disable-next-line no-await-in-loop
        await Lesson.findOrCreate({
          where: { slug: slugify(`${co.title}-lecon-${i + 1}`) },
          defaults: {
            courseId: course.id,
            title: `Leçon n°${i + 1} : ${le.title}`,
            position: i + 1,
            priceCents: le.price,
            content: LOREM,
            videoUrl: null,
            ...audit,
          },
        });
      }
    }
  }
}

if (require.main === module) {
  // eslint-disable-next-line global-require
  const { buildContainer } = require('../container');
  const c = buildContainer();
  seed(c)
    .then(() => { console.log('Seed completed.'); return c.sequelize.close(); })
    .catch((err) => { console.error(err); process.exit(1); });
}

module.exports = { seed };
