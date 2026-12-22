/**
 * @file Dependency injection container: builds every layer once and wires
 * them together (models -> repositories -> services -> controllers).
 * Tests call it with overrides (in-memory SQLite, fake mailer...).
 * @module container
 */

const baseConfig = require('./config/env');
const { createSequelize } = require('./config/database');
const { initModels } = require('./models');
const { createRepositories } = require('./repositories');
const MailService = require('./services/MailService');
const AuthService = require('./services/AuthService');
const CatalogService = require('./services/CatalogService');
const OrderService = require('./services/OrderService');
const ProgressService = require('./services/ProgressService');
const AdminService = require('./services/AdminService');
const { createPaymentProvider } = require('./services/payment');
const AuthController = require('./controllers/AuthController');
const CatalogController = require('./controllers/CatalogController');
const OrderController = require('./controllers/OrderController');
const ProgressController = require('./controllers/ProgressController');
const AdminController = require('./controllers/AdminController');
const { createCsrf } = require('./middlewares/csrf');

/**
 * @param {object} [overrides] - Replacements for tests.
 * @param {object} [overrides.config] - Configuration.
 * @param {object} [overrides.sequelize] - Connection.
 * @param {object} [overrides.mailTransport] - Nodemailer transport.
 * @param {object} [overrides.paymentProvider] - Payment provider.
 * @param {Console} [overrides.logger] - Logger.
 * @returns {object} Container with every component.
 */
function buildContainer(overrides = {}) {
  const config = overrides.config || baseConfig;
  const logger = overrides.logger || console;
  const sequelize = overrides.sequelize || createSequelize(config.db);
  const models = initModels(sequelize);
  const repositories = createRepositories(models);

  const mailService = new MailService({ config, transport: overrides.mailTransport, logger });
  const paymentProvider = overrides.paymentProvider || createPaymentProvider(config, logger);
  const deps = {
    ...repositories, sequelize, config, mailService, paymentProvider,
  };

  const authService = new AuthService(deps);
  const catalogService = new CatalogService(deps);
  const orderService = new OrderService(deps);
  const progressService = new ProgressService(deps);
  const adminService = new AdminService(deps);

  return {
    config,
    logger,
    sequelize,
    models,
    ...repositories,
    mailService,
    paymentProvider,
    authService,
    catalogService,
    orderService,
    progressService,
    adminService,
    authController: new AuthController({ authService, config }),
    catalogController: new CatalogController({ catalogService }),
    orderController: new OrderController({ orderService }),
    progressController: new ProgressController({ progressService }),
    adminController: new AdminController({ adminService }),
    csrf: createCsrf(config),
  };
}

module.exports = { buildContainer };
