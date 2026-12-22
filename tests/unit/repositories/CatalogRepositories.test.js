/**
 * Data access component tests: Theme, Course and Lesson repositories.
 */

const { createTestContainer } = require('../../helpers/testContainer');

let c;
beforeEach(async () => { c = await createTestContainer(); });
afterEach(() => c.sequelize.close());

describe('ThemeRepository', () => {
  test('findCatalog() returns the 4 beta themes with courses and lessons', async () => {
    const themes = await c.themeRepository.findCatalog();
    expect(themes.map((t) => t.name)).toEqual(['Musique', 'Informatique', 'Jardinage', 'Cuisine']);
    const music = themes[0].toJSON();
    expect(music.courses).toHaveLength(2);
    expect(music.courses[0].lessons).toHaveLength(2);
  });

  test('findCatalog() never exposes lesson content (security)', async () => {
    const json = JSON.stringify(await c.themeRepository.findCatalog());
    expect(json).not.toContain('Lorem ipsum');
  });

  test('findLessonIds() returns every lesson of a theme', async () => {
    const music = (await c.themeRepository.findAll({ where: { name: 'Musique' } }))[0];
    expect(await c.themeRepository.findLessonIds(music.id)).toHaveLength(4);
  });
});

describe('CourseRepository', () => {
  test('stores prices in cents and returns lessons in order', async () => {
    const [guitar] = await c.courseRepository.findAll({ where: { slug: 'cursus-d-initiation-a-la-guitare' } });
    expect(guitar.priceCents).toBe(5000);
    const full = await c.courseRepository.findWithLessons(guitar.id);
    expect(full.theme.name).toBe('Musique');
    expect(full.lessons.map((l) => l.position)).toEqual([1, 2]);
    expect(full.lessons[0].content).toBeUndefined();
  });

  test('rejects a negative price (model validation)', async () => {
    await expect(c.courseRepository.create({
      themeId: 1, title: 'X', slug: 'x', priceCents: -10,
    })).rejects.toThrow();
  });
});

describe('LessonRepository', () => {
  test('findWithCourse() loads the course and the theme', async () => {
    const lesson = await c.lessonRepository.findWithCourse(1);
    expect(lesson.content).toContain('Lorem ipsum');
    expect(lesson.course.theme).toBeDefined();
  });

  test('a lesson cannot be created without a course title / content', async () => {
    await expect(c.lessonRepository.create({ courseId: 1, slug: 'abc', priceCents: 100 })).rejects.toThrow();
  });
});
