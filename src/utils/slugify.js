/**
 * @file Builds URL-friendly slugs ("Leçon n°1 : Découverte" -> "lecon-n1-decouverte").
 * @module utils/slugify
 */

/**
 * @param {string} text - Any text.
 * @returns {string} Lower-case slug made of [a-z0-9-].
 */
function slugify(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160);
}

module.exports = slugify;
