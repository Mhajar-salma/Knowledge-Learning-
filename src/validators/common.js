/**
 * @file Small, dependency-free input validators used by the services.
 * Every value coming from a client is considered untrusted (defensive style).
 * @module validators/common
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Normalises and validates an e-mail address.
 * @param {*} value - Raw value.
 * @returns {string|null} Lower-cased e-mail, or null if invalid.
 */
function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  return email.length <= 190 && EMAIL_REGEX.test(email) ? email : null;
}

/**
 * Validates a person name (letters, spaces, apostrophes, hyphens).
 * @param {*} value - Raw value.
 * @returns {string|null} Trimmed name, or null if invalid.
 */
function normalizeName(value) {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  return name.length >= 1 && name.length <= 80 && /^[\p{L}][\p{L} '\-]*$/u.test(name) ? name : null;
}

/**
 * Parses a strictly positive integer identifier.
 * @param {*} value - Raw value (route param, body field...).
 * @returns {number|null} The id, or null when it is not a valid id.
 */
function parseId(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 4294967295 ? n : null;
}

/**
 * Validates a non-empty string with a maximum length.
 * @param {*} value - Raw value.
 * @param {number} max - Maximum length.
 * @returns {string|null} Trimmed string or null.
 */
function requiredString(value, max) {
  if (typeof value !== 'string') return null;
  const s = value.trim();
  return s.length > 0 && s.length <= max ? s : null;
}

/**
 * Parses a price given in cents (non-negative integer, max 1 000 000 €).
 * @param {*} value - Raw value.
 * @returns {number|null} Price in cents or null.
 */
function parsePriceCents(value) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 100000000 ? n : null;
}

module.exports = { normalizeEmail, normalizeName, parseId, requiredString, parsePriceCents };
