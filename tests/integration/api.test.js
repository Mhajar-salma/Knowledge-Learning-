/**
 * Integration tests through HTTP (supertest): routes, middlewares (CSRF,
 * authentication, roles) and the complete customer journey.
 */

const request = require('supertest');
const { createApp } = require('../../src/app');
const { createTestContainer, lastActivationToken } = require('../helpers/testContainer');

let c;
let app;
beforeEach(async () => {
  c = await createTestContainer();
  app = createApp(c);
});
afterEach(() => c.sequelize.close());

/**
 * Creates a cookie-keeping agent that already holds a CSRF token.
 * @returns {Promise<{agent: object, csrf: string}>} Agent and token.
 */
async function browser() {
  const agent = request.agent(app);
  const res = await agent.get('/api/csrf-token').expect(200);
  return { agent, csrf: res.body.csrfToken };
}

/**
 * Logs a browser in.
 * @param {string} email - E-mail.
 * @param {string} password - Password.
 * @returns {Promise<{agent: object, csrf: string}>} Logged-in browser.
 */
async function loggedIn(email, password) {
  const b = await browser();
  await b.agent.post('/api/auth/login').set('X-CSRF-Token', b.csrf).send({ email, password }).expect(200);
  return b;
}

describe('CSRF middleware', () => {
  test('a POST without CSRF token is rejected with 403', async () => {
    const res = await request(app).post('/api/auth/login')
      .send({ email: 'client@knowledge-learning.test', password: 'Client!2026secure' });
    expect(res.status).toBe(403);
  });

  test('a POST with a token from another browser session is rejected', async () => {
    const victim = await browser();
    const attacker = await browser();
    const res = await attacker.agent.post('/api/auth/login').set('X-CSRF-Token', victim.csrf)
      .send({ email: 'client@knowledge-learning.test', password: 'Client!2026secure' });
    expect(res.status).toBe(403);
  });
});

describe('Authentication over HTTP', () => {
  test('login sets an httpOnly cookie and /auth/me returns the user', async () => {
    const b = await browser();
    const res = await b.agent.post('/api/auth/login').set('X-CSRF-Token', b.csrf)
      .send({ email: 'client@knowledge-learning.test', password: 'Client!2026secure' });
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie'].join(';')).toMatch(/kl_token=.*HttpOnly/);
    expect(res.body.user.passwordHash).toBeUndefined();
    const me = await b.agent.get('/api/auth/me');
    expect(me.body.user.email).toBe('client@knowledge-learning.test');
  });

  test('logout clears the session', async () => {
    const b = await loggedIn('client@knowledge-learning.test', 'Client!2026secure');
    await b.agent.post('/api/auth/logout').set('X-CSRF-Token', b.csrf).expect(204);
    expect((await b.agent.get('/api/auth/me')).body.user).toBeNull();
  });
});

describe('Access control', () => {
  test('lesson content requires authentication then a purchase', async () => {
    expect((await request(app).get('/api/lessons/1')).status).toBe(401);
    const b = await loggedIn('client@knowledge-learning.test', 'Client!2026secure');
    expect((await b.agent.get('/api/lessons/1')).status).toBe(403);
  });

  test('the back office is reserved to administrators', async () => {
    expect((await request(app).get('/api/admin/users')).status).toBe(401);
    const client = await loggedIn('client@knowledge-learning.test', 'Client!2026secure');
    expect((await client.agent.get('/api/admin/users')).status).toBe(403);
    const admin = await loggedIn(c.config.admin.email, c.config.admin.password);
    const res = await admin.agent.get('/api/admin/users');
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  test('an admin can manage content and see purchases', async () => {
    const admin = await loggedIn(c.config.admin.email, c.config.admin.password);
    const theme = await admin.agent.post('/api/admin/themes').set('X-CSRF-Token', admin.csrf)
      .send({ name: 'Photographie' }).expect(201);
    expect(theme.body.theme.createdBy).toBe(1);
    await admin.agent.delete(`/api/admin/themes/${theme.body.theme.id}`).set('X-CSRF-Token', admin.csrf).expect(204);
    await admin.agent.delete('/api/admin/themes/1').set('X-CSRF-Token', admin.csrf).expect(409); // has courses
    await admin.agent.get('/api/admin/orders').expect(200);
  });

  test('unknown API routes return a JSON 404', async () => {
    const res = await request(app).get('/api/nothing');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });
});

describe('Complete customer journey', () => {
  test('register -> activate by e-mail -> login -> buy a course -> validate lessons -> certification', async () => {
    const b = await browser();
    const csrf = { 'X-CSRF-Token': b.csrf };

    // 1. Register: inactive client account
    const reg = await b.agent.post('/api/auth/register').set(csrf).send({
      email: 'jury@test.fr', password: 'Jardin!2026ok', firstName: 'Jury', lastName: 'Examen',
    }).expect(201);
    expect(reg.body.user.role.name).toBe('client');

    // 2. Login before activation: allowed, but buying is refused
    await b.agent.post('/api/auth/login').set(csrf).send({ email: 'jury@test.fr', password: 'Jardin!2026ok' }).expect(200);
    await b.agent.post('/api/orders/checkout').set(csrf).send({ type: 'course', id: 4 }).expect(403);

    // 3. Activation with the link received by e-mail
    await b.agent.post('/api/auth/activate').set(csrf).send({ token: lastActivationToken(c.mails) }).expect(200);
    await b.agent.post('/api/auth/login').set(csrf).send({ email: 'jury@test.fr', password: 'Jardin!2026ok' }).expect(200);

    // 4. Buy the gardening course (id 4) and come back from the payment page
    const checkout = await b.agent.post('/api/orders/checkout').set(csrf).send({ type: 'course', id: 4 }).expect(201);
    const sessionId = new URL(checkout.body.checkoutUrl).searchParams.get('session_id');
    const paid = await b.agent.post('/api/orders/confirm').set(csrf).send({ sessionId }).expect(200);
    expect(paid.body.order.status).toBe('paid');

    // 5. Course page shows owned lessons, lesson page shows content
    const course = await b.agent.get('/api/courses/4').expect(200);
    expect(course.body.course.ownedAll).toBe(true);
    const [l1, l2] = course.body.course.lessons;
    const lesson = await b.agent.get(`/api/lessons/${l1.id}`).expect(200);
    expect(lesson.body.lesson.content).toContain('Lorem ipsum');

    // 6. Validate both lessons -> course validated -> certification
    await b.agent.post(`/api/lessons/${l1.id}/validate`).set(csrf).expect(200);
    const last = await b.agent.post(`/api/lessons/${l2.id}/validate`).set(csrf).expect(200);
    expect(last.body.courseValidated).toBe(true);
    expect(last.body.certificationObtained).toBe(true);

    const certs = await b.agent.get('/api/me/certifications').expect(200);
    expect(certs.body.certifications[0].theme.name).toBe('Jardinage');
  });
});
