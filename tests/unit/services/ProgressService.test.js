/**
 * Unit tests: lesson validation, automatic course validation and
 * certification per theme.
 */

const { createTestContainer } = require('../../helpers/testContainer');

let c;
let client;
beforeEach(async () => {
  c = await createTestContainer();
  client = await c.userRepository.findByIdWithRole(2);
});
afterEach(() => c.sequelize.close());

/**
 * Gives the client every lesson of a course.
 * @param {number} courseId - Course.
 * @returns {Promise<number[]>} Lesson ids.
 */
async function own(courseId) {
  const ids = await c.courseRepository.findLessonIds(courseId);
  await c.userLessonRepository.grantAccess(client.id, ids, null);
  return ids;
}

test('a lesson that was not bought cannot be validated', async () => {
  await expect(c.progressService.validateLesson(client, 1)).rejects.toMatchObject({ status: 403 });
});

test('validating one lesson does not validate the course', async () => {
  const [first] = await own(1);
  const result = await c.progressService.validateLesson(client, first);
  expect(result.courseValidated).toBe(false);
  expect(result.certificationObtained).toBe(false);
});

test('validating every lesson validates the course automatically', async () => {
  const ids = await own(1); // guitar (theme Music has 2 courses)
  await c.progressService.validateLesson(client, ids[0]);
  const result = await c.progressService.validateLesson(client, ids[1]);
  expect(result.courseValidated).toBe(true);
  expect(result.certificationObtained).toBe(false); // the piano course is not done yet
  expect(await c.courseValidationRepository.count({ userId: client.id, courseId: 1 })).toBe(1);
});

test('the certification is issued when every lesson of the theme is validated', async () => {
  const gardening = await c.courseRepository.findAll({ where: { slug: 'cursus-d-initiation-au-jardinage' } });
  const ids = await own(gardening[0].id);
  await c.progressService.validateLesson(client, ids[0]);
  const result = await c.progressService.validateLesson(client, ids[1]);
  expect(result.certificationObtained).toBe(true);
  const { certifications, validatedCourses } = await c.progressService.getCertifications(client);
  expect(certifications).toHaveLength(1);
  expect(certifications[0].theme.name).toBe('Jardinage');
  expect(validatedCourses).toHaveLength(1);
});

test('validating the same lesson twice changes nothing', async () => {
  const ids = await own(1);
  await c.progressService.validateLesson(client, ids[0]);
  const first = (await c.userLessonRepository.findAccess(client.id, ids[0])).validatedAt;
  await c.progressService.validateLesson(client, ids[0]);
  const second = (await c.userLessonRepository.findAccess(client.id, ids[0])).validatedAt;
  expect(second.getTime()).toBe(first.getTime());
});

test('getMyLearning() groups owned lessons by course', async () => {
  await own(1);
  const learning = await c.progressService.getMyLearning(client);
  expect(learning).toHaveLength(1);
  expect(learning[0].lessons).toHaveLength(2);
});
