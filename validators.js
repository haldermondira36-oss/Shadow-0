/**
 * ASCEND — VALIDATORS
 * Every user input in the application must be validated through this module
 * before being persisted (see PART 6 — DATA VALIDATION).
 */

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateName(value) {
  if (!isNonEmptyString(value)) return 'Enter your name to continue.';
  if (value.trim().length < 2) return 'Name must be at least 2 characters.';
  if (value.trim().length > 30) return 'Name must be under 30 characters.';
  if (!/^[\p{L}\p{N} '.-]+$/u.test(value.trim())) return 'Use only letters, numbers and basic punctuation.';
  return null;
}

export function validateAge(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'Enter a valid age.';
  if (n < 13) return 'You must be at least 13 years old.';
  if (n > 100) return 'Enter an age under 100.';
  return null;
}

export function validateHeight(value, unit = 'cm') {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'Enter a valid height.';
  if (unit === 'cm' && (n < 100 || n > 250)) return 'Enter a height between 100–250 cm.';
  if (unit === 'ft' && (n < 3 || n > 8)) return 'Enter a height between 3–8 ft.';
  return null;
}

export function validateWeight(value, unit = 'kg') {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'Enter a valid weight.';
  if (unit === 'kg' && (n < 30 || n > 300)) return 'Enter a weight between 30–300 kg.';
  if (unit === 'lb' && (n < 66 || n > 660)) return 'Enter a weight between 66–660 lb.';
  return null;
}

export function validateSelection(value, label = 'an option') {
  if (!isNonEmptyString(value)) return `Choose ${label} to continue.`;
  return null;
}

export function validateTime(value) {
  if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(value)) return 'Enter a valid time.';
  return null;
}

/** Safely coerces and clamps a numeric value, guarding against corrupted local data. */
export function safeNumber(value, fallback = 0, min = -Infinity, max = Infinity) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}
