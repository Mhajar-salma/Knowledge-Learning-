/**
 * Data access component tests: UserRepository and RoleRepository.
 * Functional tests (CRUD, queries) and security tests (secrets never
 * exposed, mass assignment, SQL injection, uniqueness).
 */

const { createTestContainer } = require('../../helpers/testContainer');

let c;
let clientRoleId;

beforeEach(async () => {
  c = await createTestContainer();
  clientRoleId = (await c.roleRepository.findByName('client')).id;
});
afterEach(() => c.sequelize.close());

/** @returns {object} Valid user data. */
const userData = (email = 'alice@test.fr') => ({
  email, passwordHash: '$2b$04$hash', firstName: 'Alice', lastName: 'Martin', roleId: clientRoleId,
});

describe('RoleRepository (functional)', () => {
  test('the three roles exist after seeding', async () => {
    const names = (await c.roleRepository.findAll()).map((r) => r.name).sort();
    expect(names).toEqual(['admin', 'client', 'editor']);
  });
});

describe('UserRepository (functional)', () => {
  test('create() stores audit columns created_by / updated_by and timestamps', async () => {
    const user = await c.userRepository.create(userData(), 1);
    expect(user.id).toBeGreaterThan(0);
    expect(user.createdBy).toBe(1);
    expect(user.updatedBy).toBe(1);
    expect(user.createdAt).toBeInstanceOf(Date);
    expect(user.updatedAt).toBeInstanceOf(Date);
  });

  test('update() changes the row and updated_by', async () => {
    const user = await c.userRepository.create(userData());
    const updated = await c.userRepository.update(user.id, { firstName: 'Alicia' }, 7);
    expect(updated.firstName).toBe('Alicia');
    expect(updated.updatedBy).toBe(7);
  });

  test('update() / delete() return null / false for an unknown id', async () => {
    expect(await c.userRepository.update(9999, { firstName: 'X' })).toBeNull();
    expect(await c.userRepository.delete(9999)).toBe(false);
  });

  test('findByIdWithRole() includes the role', async () => {
    const user = await c.userRepository.create(userData());
    const found = await c.userRepository.findByIdWithRole(user.id);
    expect(found.role.name).toBe('client');
  });

  test('emailExists() detects an existing e-mail', async () => {
    await c.userRepository.create(userData());
    expect(await c.userRepository.emailExists('alice@test.fr')).toBe(true);
    expect(await c.userRepository.emailExists('bob@test.fr')).toBe(false);
  });
});

describe('UserRepository (security)', () => {
  test('the password hash is never returned by default queries nor in JSON', async () => {
    const user = await c.userRepository.create(userData());
    const found = await c.userRepository.findById(user.id);
    expect(found.passwordHash).toBeUndefined();
    expect(JSON.stringify(user)).not.toContain('passwordHash');
    const all = await c.userRepository.findAllWithRole();
    expect(JSON.stringify(all)).not.toContain('$2b$');
  });

  test('only findByEmailWithSecrets() exposes the hash (for login)', async () => {
    await c.userRepository.create(userData());
    const withSecrets = await c.userRepository.findByEmailWithSecrets('alice@test.fr');
    expect(withSecrets.passwordHash).toBe('$2b$04$hash');
  });

  test('non-whitelisted attributes are ignored (mass assignment)', async () => {
    const user = await c.userRepository.create({ ...userData(), id: 424242, createdBy: 99 }, null);
    expect(user.id).not.toBe(424242);
    expect(user.createdBy).toBeNull();
  });

  test('SQL injection payloads are treated as plain values', async () => {
    await c.userRepository.create(userData());
    expect(await c.userRepository.findByEmailWithSecrets("' OR '1'='1")).toBeNull();
    expect(await c.userRepository.emailExists("alice@test.fr' --")).toBe(false);
    expect(await c.userRepository.count()).toBe(3); // admin + demo client + alice: nothing dropped
  });

  test('the e-mail is unique', async () => {
    await c.userRepository.create(userData());
    await expect(c.userRepository.create(userData())).rejects.toThrow();
  });
});
