/**
 * Unit tests of the input validators (password policy and common checks).
 */

const { checkPassword } = require('../../src/validators/password');
const {
  normalizeEmail, normalizeName, parseId, parsePriceCents,
} = require('../../src/validators/common');

describe('Password policy', () => {
  test('accepts a strong password', () => {
    expect(checkPassword('Guitare!2026')).toEqual([]);
  });

  test.each([
    ['too short', 'Ab1!', /8 caractères/],
    ['no upper case', 'guitare!2026', /majuscule/],
    ['no lower case', 'GUITARE!2026', /minuscule/],
    ['no digit', 'Guitare!abcd', /chiffre/],
    ['no special character', 'Guitare2026', /spécial/],
    ['contains a space', 'Guit are!2026', /espace/],
  ])('rejects a password with %s', (_label, password, expected) => {
    expect(checkPassword(password).join(' ')).toMatch(expected);
  });

  test('rejects passwords longer than 72 bytes (bcrypt limit)', () => {
    expect(checkPassword(`Aa1!${'x'.repeat(80)}`).join(' ')).toMatch(/72/);
  });

  test('rejects non-string values', () => {
    expect(checkPassword(undefined)).toHaveLength(1);
    expect(checkPassword({ $gt: '' })).toHaveLength(1);
  });
});

describe('Common validators', () => {
  test('normalizeEmail lower-cases and trims, rejects invalid values', () => {
    expect(normalizeEmail('  Jean.Dupont@Mail.FR ')).toBe('jean.dupont@mail.fr');
    expect(normalizeEmail('not-an-email')).toBeNull();
    expect(normalizeEmail({ $ne: null })).toBeNull();
  });

  test('normalizeName accepts accents and refuses HTML', () => {
    expect(normalizeName('Hélène-Marie')).toBe('Hélène-Marie');
    expect(normalizeName('<script>')).toBeNull();
  });

  test('parseId only accepts positive integers', () => {
    expect(parseId('12')).toBe(12);
    expect(parseId('1 OR 1=1')).toBeNull();
    expect(parseId(-3)).toBeNull();
    expect(parseId('1.5')).toBeNull();
  });

  test('parsePriceCents refuses negative or decimal prices', () => {
    expect(parsePriceCents(5000)).toBe(5000);
    expect(parsePriceCents(-1)).toBeNull();
    expect(parsePriceCents(10.5)).toBeNull();
  });
});
