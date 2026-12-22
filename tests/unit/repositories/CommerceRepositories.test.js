/**
 * Data access component tests: orders, access rights, course validations
 * and certifications.
 */

const { createTestContainer } = require('../../helpers/testContainer');

let c;
let client;
beforeEach(async () => {
  c = await createTestContainer();
  [client] = await c.models.User.findAll({ where: { email: 'client@knowledge-learning.test' } });
});
afterEach(() => c.sequelize.close());

describe('OrderRepository', () => {
  test('createWithItems() creates the order and its lines', async () => {
    const order = await c.orderRepository.createWithItems(
      { userId: client.id, totalCents: 2600, paymentProvider: 'fake', paymentReference: 'ref_1' },
      [{ itemType: 'lesson', lessonId: 1, label: 'Leçon 1', unitPriceCents: 2600 }],
      client.id,
    );
    expect(order.status).toBe('pending');
    const found = await c.orderRepository.findByReference('ref_1');
    expect(found.items).toHaveLength(1);
    expect(found.items[0].createdBy).toBe(client.id);
  });

  test('findByUser() only returns the orders of that user (isolation)', async () => {
    await c.orderRepository.create({ userId: client.id, totalCents: 1, paymentProvider: 'fake' });
    await c.orderRepository.create({ userId: 1, totalCents: 1, paymentProvider: 'fake' });
    const mine = await c.orderRepository.findByUser(client.id);
    expect(mine).toHaveLength(1);
    expect(mine[0].userId).toBe(client.id);
  });

  test('rejects an unknown status (enum)', async () => {
    await expect(c.orderRepository.create({
      userId: client.id, totalCents: 1, paymentProvider: 'fake', status: 'free',
    })).rejects.toThrow();
  });
});

describe('UserLessonRepository', () => {
  test('grantAccess() is idempotent', async () => {
    expect(await c.userLessonRepository.grantAccess(client.id, [1, 2], null)).toBe(2);
    expect(await c.userLessonRepository.grantAccess(client.id, [1, 2], null)).toBe(0);
    expect(await c.userLessonRepository.findOwnedLessonIds(client.id, [1, 2, 3])).toEqual([1, 2]);
  });

  test('countValidated() only counts validated lessons', async () => {
    await c.userLessonRepository.grantAccess(client.id, [1, 2], null);
    const access = await c.userLessonRepository.findAccess(client.id, 1);
    await access.update({ validatedAt: new Date() });
    expect(await c.userLessonRepository.countValidated(client.id, [1, 2])).toBe(1);
  });

  test('a user/lesson pair is unique', async () => {
    await c.userLessonRepository.create({ userId: client.id, lessonId: 1 });
    await expect(c.userLessonRepository.create({ userId: client.id, lessonId: 1 })).rejects.toThrow();
  });
});

describe('CourseValidationRepository & CertificationRepository', () => {
  test('findOrCreate methods never create duplicates', async () => {
    const [, first] = await c.courseValidationRepository.findOrCreateValidation(client.id, 1);
    const [, second] = await c.courseValidationRepository.findOrCreateValidation(client.id, 1);
    expect([first, second]).toEqual([true, false]);

    const [cert, created] = await c.certificationRepository.findOrCreateCertification(client.id, 3);
    const [again, createdAgain] = await c.certificationRepository.findOrCreateCertification(client.id, 3);
    expect(created).toBe(true);
    expect(createdAgain).toBe(false);
    expect(again.certificateCode).toBe(cert.certificateCode);
    expect(cert.certificateCode).toMatch(/^KL-\d{4}-[A-F0-9]{8}$/);
  });

  test('findByUser() includes the theme', async () => {
    await c.certificationRepository.findOrCreateCertification(client.id, 3);
    const [cert] = await c.certificationRepository.findByUser(client.id);
    expect(cert.theme.name).toBe('Jardinage');
  });
});
