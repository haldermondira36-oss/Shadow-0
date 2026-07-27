/**
 * ASCEND — STREAK ENGINE
 * Tracks Current / Longest streak. Per PART 2B — STREAK ENGINE: missing a
 * day resets the current streak but never punishes permanently, and
 * longestStreak is never reduced.
 */

import { todayISO } from '../utils/helpers.js';

function yesterdayISO() {
  return new Date(Date.now() - 86400000).toISOString().slice(0, 10);
}

/**
 * Call once per completed mission. Only the FIRST qualifying activity of a
 * calendar day advances the streak — subsequent completions that day are
 * no-ops for streak purposes.
 */
export function registerDailyActivity(profile) {
  const today = todayISO();

  if (profile.lastActivityDate === today) {
    return { changed: false, patch: {} };
  }

  const continuedStreak = profile.lastActivityDate === yesterdayISO();
  const currentStreak = continuedStreak ? profile.currentStreak + 1 : 1;
  const longestStreak = Math.max(profile.longestStreak || 0, currentStreak);

  return {
    changed: true,
    wasReset: !continuedStreak && Boolean(profile.lastActivityDate),
    patch: { currentStreak, longestStreak, lastActivityDate: today },
  };
}

/** True if the player's streak has already lapsed as of today (for UI warnings). */
export function isStreakAtRisk(profile) {
  if (!profile.lastActivityDate) return false;
  return profile.lastActivityDate !== todayISO() && profile.lastActivityDate !== yesterdayISO();
}
