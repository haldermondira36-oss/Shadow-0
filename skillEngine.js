/**
 * ASCEND — SKILL ENGINE
 * Converts each skill's raw accumulated score (see SKILLS in config.js)
 * into a level and progress fraction. Each skill levels independently,
 * per PART 2B — SKILL SYSTEM.
 */

import { SKILLS } from '../utils/config.js';

const POINTS_PER_SKILL_LEVEL = 40;

export function skillLevel(rawScore) {
  return 1 + Math.floor((rawScore || 0) / POINTS_PER_SKILL_LEVEL);
}

export function skillProgress(rawScore) {
  const remainder = (rawScore || 0) % POINTS_PER_SKILL_LEVEL;
  return remainder / POINTS_PER_SKILL_LEVEL;
}

/** Returns every skill in SKILLS annotated with the player's current level/progress. */
export function getSkillTree(profile) {
  return SKILLS.map((skill) => {
    const raw = profile[skill.field] ?? 0;
    return {
      ...skill,
      rawScore: raw,
      level: skillLevel(raw),
      progress: skillProgress(raw),
    };
  });
}
