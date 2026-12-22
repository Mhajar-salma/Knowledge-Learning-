/**
 * @file Sends transactional e-mails (account activation) with Nodemailer.
 * When no SMTP server is configured, messages are not sent but the
 * activation link is printed in the server console so the account can still
 * be activated during a demo.
 * @module services/MailService
 */

const nodemailer = require('nodemailer');

/** Service responsible for outgoing e-mails. */
class MailService {
  /**
   * @param {object} deps - Dependencies.
   * @param {object} deps.config - Application configuration.
   * @param {object} [deps.transport] - Nodemailer transport (injected in tests).
   * @param {Console} [deps.logger] - Logger.
   */
  constructor({ config, transport, logger = console }) {
    this.config = config;
    this.logger = logger;
    this.smtpConfigured = Boolean(config.mail.host);
    this.transport = transport || (this.smtpConfigured
      ? nodemailer.createTransport({
        host: config.mail.host,
        port: config.mail.port,
        secure: config.mail.port === 465,
        auth: config.mail.user ? { user: config.mail.user, pass: config.mail.password } : undefined,
      })
      : nodemailer.createTransport({ jsonTransport: true }));
  }

  /**
   * Builds the public activation URL.
   * @param {string} token - Clear activation token.
   * @returns {string} URL of the front-end activation page.
   */
  buildActivationLink(token) {
    return `${this.config.appUrl}/activation?token=${encodeURIComponent(token)}`;
  }

  /**
   * Sends the "activate your account" e-mail.
   * @param {{email: string, firstName: string}} user - Recipient.
   * @param {string} token - Clear activation token.
   * @returns {Promise<{link: string, messageId: (string|undefined)}>} Result.
   */
  async sendActivationEmail(user, token) {
    const link = this.buildActivationLink(token);
    const hours = this.config.security.activationTtlHours;
    const info = await this.transport.sendMail({
      from: this.config.mail.from,
      to: user.email,
      subject: 'Activez votre compte Knowledge Learning',
      text: `Bonjour ${user.firstName},\n\nBienvenue sur Knowledge Learning !\n`
        + `Pour activer votre compte, ouvrez ce lien (valable ${hours} h) :\n${link}\n`,
      html: `<p>Bonjour ${escapeHtml(user.firstName)},</p>`
        + '<p>Bienvenue sur <strong>Knowledge Learning</strong> !</p>'
        + `<p><a href="${link}">Activer mon compte</a> (lien valable ${hours} h)</p>`,
    });
    if (!this.smtpConfigured && !this.config.isTest) {
      this.logger.info(`[mail] SMTP not configured - activation link for ${user.email}: ${link}`);
    }
    return { link, messageId: info && info.messageId };
  }
}

/**
 * Escapes HTML special characters (protection against HTML injection in e-mails).
 * @param {string} value - Raw text.
 * @returns {string} Escaped text.
 */
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

module.exports = MailService;
