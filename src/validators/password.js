/**
 * @file Password policy. A password must be "eligible" before being hashed:
 * length between 8 and 72 characters (72 is the bcrypt input limit), at least
 * one lower-case letter, one upper-case letter, one digit and one special
 * character, and no white space.
 * @module validators/password
 */

const MIN_LENGTH = 8;
const MAX_LENGTH = 72;

/**
 * Checks a candidate password against the policy.
 * @param {*} password - Value received from the client.
 * @returns {string[]} List of broken rules (empty array when valid).
 */
function checkPassword(password) {
  if (typeof password !== 'string') return ['Le mot de passe est obligatoire.'];
  const errors = [];
  if (password.length < MIN_LENGTH) errors.push(`Au moins ${MIN_LENGTH} caractères.`);
  if (Buffer.byteLength(password, 'utf8') > MAX_LENGTH) errors.push(`Au plus ${MAX_LENGTH} caractères.`);
  if (!/[a-z]/.test(password)) errors.push('Au moins une lettre minuscule.');
  if (!/[A-Z]/.test(password)) errors.push('Au moins une lettre majuscule.');
  if (!/[0-9]/.test(password)) errors.push('Au moins un chiffre.');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('Au moins un caractère spécial.');
  if (/\s/.test(password)) errors.push("Pas d'espace.");
  return errors;
}

module.exports = { checkPassword, MIN_LENGTH, MAX_LENGTH };
