/**
 * ASCEND — ID GENERATOR
 * Produces collision-resistant local IDs without any network dependency.
 */

export function generateId(prefix = 'id') {
  const time = Date.now().toString(36);
  const random = (crypto.getRandomValues
    ? crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
    : Math.random().toString(36).slice(2));
  return `${prefix}_${time}_${random}`;
}
