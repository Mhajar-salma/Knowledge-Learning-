/**
 * @file HTTP layer of authentication: reads the request, calls the
 * AuthService, writes the response. No business rule lives here.
 * @module controllers/AuthController
 */

const { AUTH_COOKIE, authCookieOptions } = require('../middlewares/auth');

/** Authentication endpoints. */
class AuthController {
  /** @param {{authService: object, config: object}} deps - Dependencies. */
  constructor({ authService, config }) {
    this.auth = authService;
    this.config = config;
  }

  /** POST /api/auth/register */
  register = async (req, res) => {
    const { user } = await this.auth.register(req.body);
    res.status(201).json({
      user,
      message: 'Compte créé. Consultez vos e-mails pour activer votre compte.',
    });
  };

  /** POST /api/auth/activate  body: { token } */
  activate = async (req, res) => {
    const user = await this.auth.activate(req.body && req.body.token);
    res.json({ user, message: 'Votre compte est activé.' });
  };

  /** POST /api/auth/resend-activation  body: { email } */
  resendActivation = async (req, res) => {
    await this.auth.resendActivation(req.body && req.body.email);
    res.json({ message: 'Si un compte non activé existe, un nouveau lien a été envoyé.' });
  };

  /** POST /api/auth/login  body: { email, password } */
  login = async (req, res) => {
    const { user, token } = await this.auth.login(req.body && req.body.email, req.body && req.body.password);
    res.cookie(AUTH_COOKIE, token, authCookieOptions(this.config));
    res.json({ user });
  };

  /** POST /api/auth/logout */
  logout = async (req, res) => {
    res.clearCookie(AUTH_COOKIE, { ...authCookieOptions(this.config), maxAge: undefined });
    res.status(204).end();
  };

  /** GET /api/auth/me */
  me = async (req, res) => {
    res.json({ user: req.user || null });
  };
}

module.exports = AuthController;
