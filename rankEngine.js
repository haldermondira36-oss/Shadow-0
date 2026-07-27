/**
 * ASCEND — RANK ENGINE
 * Rank is derived from total progression (level as the primary driver, with
 * discipline as a gate) rather than XP alone, per design spec.
 */

import { RANKS } from '../utils/config.js';

/** Returns the rank object a player currently qualifies for. */
export function resolveRank(profile) {
  const disciplineGate = profile.disciplineScore >= 30 ? 0 : 1;
  let resolved = RANKS[0];

  for (const rank of RANKS) {
    const levelQualifies = profile.level >= rank.minLevel;
    const disciplinePenaltyOk = rank.minLevel <= 10 || disciplineGate === 0;
    if (levelQualifies && disciplinePenaltyOk) {
      resolved = rank;
    }
  }
  return resolved;
}

/** Returns true if the player's current rank is at or above the given rank key. */
export function isRankAtLeast(profile, rankKey) {
  const currentIndex = RANKS.findIndex((r) => r.key === profile.currentRank);
  const targetIndex = RANKS.findIndex((r) => r.key === rankKey);
  if (currentIndex === -1 || targetIndex === -1) return false;
  return currentIndex >= targetIndex;
}
/** Returns { current, next, progress } describing distance to the next rank. */
export function rankProgress(profile) {
  const current = resolveRank(profile);
  const currentIndex = RANKS.findIndex((r) => r.key === current.key);
  const next = RANKS[currentIndex + 1] || null;

  if (!next) {
    return { current, next: null, progress: 1 };
  }

  const span = next.minLevel - current.minLevel;
  const advanced = profile.level - current.minLevel;
  return {
    current,
    next,
    progress: Math.max(0, Math.min(1, advanced / span)),
  };
}
