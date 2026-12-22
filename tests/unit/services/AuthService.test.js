/**
 * Unit tests: account creation, e-mail activation and login.
 */

const bcrypt = require('bcrypt');
const { createTestContainer, lastActivationToken } = require('../../helpers/testContainer');

let c;
beforeEach(async () => { c = await createTestContainer(); });
afterEach(() => c.sequelize.close());

const valid = {
  email: 'Nouveau@Test.fr', password: 'Piano!2026ok', firstName: 'Léa', lastName: 'Durand',
};

describe('AuthService.register (account creation)', () => {
  test('creates an INACTIVE account with the "client" role and a hashed password', async () => {
    const { user } = await c.authService.register(valid);
    expect(user.email).toBe('nouveau@test.fr');
    expect(user.role.name).toBe('client');
    expect(user.isActive).toBe(false);

    const stored = await c.userRepository.findByEmailWithSecrets('nouveau@test.fr');
    expect(stored.passwordHash).not.toBe(valid.password);
    expect(stored.passwordHash).toMatch(/^\$2b\$/);
    expect(await bcrypt.compare(valid.password, stored.passwordHash)).toBe(true);
  });

  test('sends an activation e-mail and stores only the token hash', async () => {
    await c.authService.register(valid);
    expect(c.mails.sent).toHaveLength(1);
    expect(c.mails.sent[0].to).toBe('nouveau@test.fr');
    const token = lastActivationToken(c.mails);
    const stored = await c.userRepository.findByEmailWithSecrets('nouveau@test.fr');
    expect(stored.activationTokenHash).toHaveLength(64);
    expect(stored.activationTokenHash).not.toBe(token);
  });

  test('ignores a role sent by the visitor (privilege escalation attempt)', async () => {
    const { user } = await c.authService.register({ ...valid, role: 'admin', roleId: 1, isActive: true });
    expect(user.role.name).toBe('client');
    expect(user.isActive).toBe(false);
  });

  test('refuses a weak password with the list of broken rules', async () => {
    await expect(c.authService.register({ ...valid, password: 'abc' }))
      .rejects.toMatchObject({ status: 400, details: { password: expect.any(Array) } });
  });

  test('refuses an e-mail already used', async () => {
    await c.authService.register(valid);
    await expect(c.authService.register(valid)).rejects.toMatchObject({ status: 409 });
  });
});

describe('AuthService.activate (e-mail validation)', () => {
  test('activates the account with the token received by e-mail, only once', async () => {
    await c.authService.register(valid);
    const token = lastActivationToken(c.mails);
    const user = await c.authService.activate(token);
    expect(user.isActive).toBe(true);
    expect(user.activatedAt).toBeInstanceOf(Date);
    await expect(c.authService.activate(token)).rejects.toMatchObject({ status: 400 });
  });

  test('refuses a malformed or unknown token', async () => {
    await expect(c.authService.activate('123')).rejects.toMatchObject({ status: 400 });
    await expect(c.authService.activate('a'.repeat(64))).rejects.toMatchObject({ status: 400 });
  });

  test('refuses an expired token', async () => {
    const { user } = await c.authService.register(valid);
    await c.userRepository.update(user.id, { activationExpiresAt: new Date(Date.now() - 1000) });
    await expect(c.authService.activate(lastActivationToken(c.mails)))
      .rejects.toMatchObject({ status: 400, message: expect.stringMatching(/expiré/) });
  });

  test('resendActivation() sends a new working link', async () => {
    await c.authService.register(valid);
    await c.authService.resendActivation('nouveau@test.fr');
    expect(c.mails.sent).toHaveLength(2);
    const user = await c.authService.activate(lastActivationToken(c.mails));
    expect(user.isActive).toBe(true);
  });
});

describe('AuthService.login (connection)', () => {
  test('returns the user and a JWT that identifies him', async () => {
    const { user, token } = await c.authService.login('client@knowledge-learning.test', 'Client!2026secure');
    expect(user.role.name).toBe('client');
    const fromToken = await c.authService.getUserFromToken(token);
    expect(fromToken.id).toBe(user.id);
  });

  test('refuses a wrong password or an unknown e-mail with the same message', async () => {
    const wrong = c.authService.login('client@knowledge-learning.test', 'Bad!2026pass');
    const unknown = c.authService.login('nobody@test.fr', 'Bad!2026pass');
    await expect(wrong).rejects.toMatchObject({ status: 401, message: 'E-mail ou mot de passe incorrect.' });
    await expect(unknown).rejects.toMatchObject({ status: 401, message: 'E-mail ou mot de passe incorrect.' });
  });

  test('rejects a forged or tampered token', async () => {
    const { token } = await c.authService.login('client@knowledge-learning.test', 'Client!2026secure');
    expect(await c.authService.getUserFromToken(`${token}x`)).toBeNull();
    expect(await c.authService.getUserFromToken('not.a.jwt')).toBeNull();
  });

  test('full scenario: register -> activate -> login', async () => {
    await c.authService.register(valid);
    await c.authService.activate(lastActivationToken(c.mails));
    const { user } = await c.authService.login(valid.email, valid.password);
    expect(user.isActive).toBe(true);
    expect(user.lastLoginAt).toBeInstanceOf(Date);
  });
});
