/**
 * ASCEND — XP ENGINE
 * All level-progression math lives here. Nothing else in the app may
 * compute XP requirements independently.
 */

import { LEVEL_CURVE } from '../utils/config.js';

/** XP required to advance FROM the given level to the next one. */
export function xpRequiredForLevel(level) {
  const { BASE, EXPONENT } = LEVEL_CURVE;
  return Math.round(BASE * Math.pow(level, EXPONENT) + BASE);
}

/** Total cumulative XP needed to reach the given level from level 1. */
export function cumulativeXpForLevel(targetLevel) {
  let total = 0;
  for (let lvl = 1; lvl < targetLevel; lvl += 1) {
    total += xpRequiredForLevel(lvl);
  }
  return total;
}

/**
 * Applies an XP gain to a player state and resolves any level-ups.
 * Returns a result describing what changed so the UI can animate it.
 */
export function applyXpGain(profile, amount) {
  const startLevel = profile.level;
  let xp = profile.xp + amount;
  let level = profile.level;
  let leveledUp = false;
  const levelsGained = [];

  let required = xpRequiredForLevel(level);
  while (xp >= required) {
    xp -= required;
    level += 1;
    leveledUp = true;
    levelsGained.push(level);
    required = xpRequiredForLevel(level);
  }

  return {
    xp,
    level,
    leveledUp,
    levelsGained,
    xpGained: amount,
    xpToNextLevel: xpRequiredForLevel(level),
    startLevel,
  };
}

/** Progress fraction (0–1) toward the player's next level, for the XP bar. */
export function levelProgress(profile) {
  const required = xpRequiredForLevel(profile.level);
  return Math.max(0, Math.min(1, profile.xp / required));
}
