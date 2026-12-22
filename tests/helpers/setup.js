/**
 * Jest setup: hides the harmless SQLite warning about UNSIGNED integers
 * (the models use UNSIGNED for MySQL; SQLite simply ignores it).
 */
const originalWarn = console.warn;
console.warn = (...args) => {
  if (String(args[0]).includes('SQLite does not support')) return;
  originalWarn(...args);
};
