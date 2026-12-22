/**
 * @file Registration, e-mail activation and login.
 * @module services/AuthService
 */

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const HttpError = require('../utils/HttpError');
const { checkPassword } = require('../validators/password');
const { normalizeEmail, normalizeName } = require('../validators/common');
const { ROLES } = require('../models');

/** A valid bcrypt hash used to keep login timing constant when the e-mail is unknown. */
const DUMMY_HASH = '$2b$12$BmeW3982K4DzqiTtihXGve0kZfpmtGbbVg9mJMsFwfu59frOGyzZG';

/**
 * Hashes a clear token with SHA-256 (only hashes are stored in database).
 * @param {string} token - Clear token.
 * @returns {string} Hex digest.
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** Authentication business logic. */
class AuthService {
  /**
   * @param {object} deps - Dependencies.
   * @param {UserRepository} deps.userRepository - Users DAO.
   * @param {RoleRepository} deps.roleRepository - Roles DAO.
   * @param {MailService} deps.mailService - Mailer.
   * @param {object} deps.config - Configuration.
   */
  constructor({ userRepository, roleRepository, mailService, config }) {
    this.users = userRepository;
    this.roles = roleRepository;
    this.mail = mailService;
    this.config = config;
  }

  /**
   * Creates an inactive account with the "client" role and sends the
   * activation e-mail. The role can never be chosen by the visitor.
   * @param {object} input - Raw request body.
   * @param {string} input.email - E-mail.
   * @param {string} input.password - Clear password (checked against the policy).
   * @param {string} input.firstName - First name.
   * @param {string} input.lastName - Last name.
   * @returns {Promise<{user: object, activationLink: string}>} Created user.
   * @throws {HttpError} 400 on invalid input, 409 if the e-mail is taken.
   */
  async register(input = {}) {
    const email = normalizeEmail(input.email);
    const firstName = normalizeName(input.firstName);
    const lastName = normalizeName(input.lastName);
    const errors = {};
    if (!email) errors.email = ['Adresse e-mail invalide.'];
    if (!firstName) errors.firstName = ['Prénom invalide.'];
    if (!lastName) errors.lastName = ['Nom invalide.'];
    const pwdErrors = checkPassword(input.password);
    if (pwdErrors.length) errors.password = pwdErrors;
    if (Object.keys(errors).length) throw HttpError.badRequest('Données invalides', errors);

    if (await this.users.emailExists(email)) {
      throw HttpError.conflict('Un compte existe déjà avec cette adresse e-mail.');
    }

    const clientRole = await this.roles.findByName(ROLES.CLIENT);
    if (!clientRole) throw new Error('Role "client" is missing: run the seed script');

    const token = crypto.randomBytes(32).toString('hex');
    const passwordHash = await bcrypt.hash(input.password, this.config.security.bcryptRounds);
    const user = await this.users.create({
      email,
      passwordHash,
      firstName,
      lastName,
      roleId: clientRole.id,
      isActive: false,
      activationTokenHash: hashToken(token),
      activationExpiresAt: this.expiryDate(),
    });

    const { link } = await this.mail.sendActivationEmail(user, token);
    const fresh = await this.users.findByIdWithRole(user.id);
    return { user: fresh, activationLink: link };
  }

  /**
   * Activates an account from the token received by e-mail.
   * @param {*} token - Clear token from the activation link.
   * @returns {Promise<object>} Activated user.
   * @throws {HttpError} 400 if the token is malformed, unknown or expired.
   */
  async activate(token) {
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
      throw HttpError.badRequest("Lien d'activation invalide.");
    }
    const user = await this.users.findByActivationTokenHash(hashToken(token));
    if (!user) throw HttpError.badRequest("Lien d'activation invalide ou déjà utilisé.");
    if (user.activationExpiresAt && user.activationExpiresAt.getTime() < Date.now()) {
      throw HttpError.badRequest("Lien d'activation expiré : demandez un nouveau lien.");
    }
    await this.users.update(user.id, {
      isActive: true,
      activatedAt: new Date(),
      activationTokenHash: null,
      activationExpiresAt: null,
    }, user.id);
    return this.users.findByIdWithRole(user.id);
  }

  /**
   * Sends a new activation link. Always resolves the same way, whether the
   * e-mail exists or not, so the endpoint cannot be used to list accounts.
   * @param {*} rawEmail - E-mail typed by the visitor.
   * @returns {Promise<void>}
   */
  async resendActivation(rawEmail) {
    const email = normalizeEmail(rawEmail);
    if (!email) return;
    const user = await this.users.findByEmailWithSecrets(email);
    if (!user || user.isActive) return;
    const token = crypto.randomBytes(32).toString('hex');
    await this.users.update(user.id, {
      activationTokenHash: hashToken(token),
      activationExpiresAt: this.expiryDate(),
    }, user.id);
    await this.mail.sendActivationEmail(user, token);
  }

  /**
   * Checks credentials and issues a signed JWT.
   * @param {*} rawEmail - E-mail.
   * @param {*} password - Clear password.
   * @returns {Promise<{user: object, token: string}>} Authenticated user and token.
   * @throws {HttpError} 401 with a generic message on any failure.
   */
  async login(rawEmail, password) {
    const email = normalizeEmail(rawEmail);
    const invalid = HttpError.unauthorized('E-mail ou mot de passe incorrect.');
    if (!email || typeof password !== 'string' || password.length > 200) throw invalid;

    const user = await this.users.findByEmailWithSecrets(email);
    // Always run bcrypt so response time does not reveal whether the e-mail exists.
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) throw invalid;

    await this.users.update(user.id, { lastLoginAt: new Date() }, user.id);
    const fresh = await this.users.findByIdWithRole(user.id);
    return { user: fresh, token: this.signToken(fresh) };
  }

  /**
   * @param {{id: number}} user - User.
   * @returns {string} Signed JWT (subject = user id).
   */
  signToken(user) {
    return jwt.sign({ sub: String(user.id) }, this.config.security.jwtSecret, {
      expiresIn: this.config.security.jwtExpiresIn,
    });
  }

  /**
   * Verifies a JWT and loads the corresponding user.
   * @param {*} token - Raw cookie value.
   * @returns {Promise<object|null>} User with role, or null if the token is invalid.
   */
  async getUserFromToken(token) {
    if (typeof token !== 'string' || !token) return null;
    try {
      const payload = jwt.verify(token, this.config.security.jwtSecret);
      const id = Number(payload.sub);
      if (!Number.isInteger(id)) return null;
      return await this.users.findByIdWithRole(id);
    } catch (err) {
      return null;
    }
  }

  /** @returns {Date} Expiry date of a new activation link. */
  expiryDate() {
    return new Date(Date.now() + this.config.security.activationTtlHours * 3600 * 1000);
  }
}

module.exports = AuthService;
module.exports.hashToken = hashToken;
