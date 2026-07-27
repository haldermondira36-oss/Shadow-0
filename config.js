/**
 * ASCEND — GAME CONFIGURATION
 * Centralized, editable balance values. Nothing here is hardcoded elsewhere.
 */

export const MISSION_XP = Object.freeze({
  WAKE_UP: 20,
  DRINK_WATER: 10,
  WORKOUT: 100,
  MEDITATION: 40,
  READING: 35,
  STUDY: 60,
  RUNNING: 80,
  HEALTHY_MEAL: 25,
  SLEEP_ON_TIME: 50,
  JOURNAL: 20,
  CUSTOM_MISSION_DEFAULT: 15,
});

/**
 * Base XP required to go from level N to N+1, using a smooth scalable curve:
 *   requirement(N) = BASE * (N ^ EXPONENT) + BASE
 * This produces gentle early-game growth and a steep late-game climb without
 * ever needing a hand-authored table.
 */
export const LEVEL_CURVE = Object.freeze({
  BASE: 100,
  EXPONENT: 1.42,
});

export const RANKS = Object.freeze([
  { key: 'E', label: 'E-Rank', minLevel: 1 },
  { key: 'D', label: 'D-Rank', minLevel: 5 },
  { key: 'C', label: 'C-Rank', minLevel: 10 },
  { key: 'B', label: 'B-Rank', minLevel: 16 },
  { key: 'A', label: 'A-Rank', minLevel: 23 },
  { key: 'S', label: 'S-Rank', minLevel: 31 },
  { key: 'SS', label: 'SS-Rank', minLevel: 40 },
  { key: 'SSS', label: 'SSS-Rank', minLevel: 50 },
  { key: 'MASTER', label: 'Master', minLevel: 62 },
  { key: 'LEGEND', label: 'Legend', minLevel: 75 },
  { key: 'MYTHIC', label: 'Mythic', minLevel: 90 },
  { key: 'ASCEND', label: 'Ascend', minLevel: 100 },
]);

export const FITNESS_GOALS = Object.freeze([
  { key: 'build_strength', label: 'Build Strength', desc: 'Get powerful, lift more' },
  { key: 'build_muscle', label: 'Build Muscle', desc: 'Grow size and definition' },
  { key: 'lose_fat', label: 'Lose Fat', desc: 'Lean out, burn energy' },
  { key: 'endurance', label: 'Endurance', desc: 'Go longer, recover faster' },
  { key: 'mobility', label: 'Mobility', desc: 'Move freely, stay flexible' },
  { key: 'general_fitness', label: 'General Fitness', desc: 'Balanced, sustainable health' },
]);

export const EXPERIENCE_LEVELS = Object.freeze([
  { key: 'beginner', label: 'Beginner', desc: 'New to structured training' },
  { key: 'novice', label: 'Novice', desc: 'A few months of experience' },
  { key: 'intermediate', label: 'Intermediate', desc: 'Consistent for 1+ years' },
  { key: 'advanced', label: 'Advanced', desc: 'Years of serious training' },
]);

export const WORKOUT_LOCATIONS = Object.freeze([
  { key: 'home', label: 'Home', desc: 'Bodyweight & minimal gear' },
  { key: 'gym', label: 'Gym', desc: 'Full equipment access' },
  { key: 'both', label: 'Both', desc: 'Flexible, wherever works' },
]);

export const ACTIVITY_LEVELS = Object.freeze([
  { key: 'sedentary', label: 'Sedentary', desc: 'Mostly sitting' },
  { key: 'light', label: 'Light', desc: 'Occasional movement' },
  { key: 'moderate', label: 'Moderate', desc: 'Active most days' },
  { key: 'high', label: 'High', desc: 'Very active lifestyle' },
]);

export const MISSION_STATUS = Object.freeze({
  LOCKED: 'locked',
  AVAILABLE: 'available',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  FAILED: 'failed',
  SKIPPED: 'skipped',
  EXPIRED: 'expired',
  REWARD_CLAIMED: 'reward_claimed',
});

/**
 * Daily quest templates (PART 2C — DAILY ROUTINE ENGINE). One instance of
 * each is generated per calendar day. `xpKey` maps into MISSION_XP so
 * reward values stay centrally tunable.
 */
export const QUEST_TEMPLATES = Object.freeze([
  {
    key: 'morning', category: 'Morning', icon: 'bolt', xpKey: 'WAKE_UP',
    title: 'Rise & Report', description: 'Start your day on schedule.',
  },
  {
    key: 'hydration', category: 'Hydration', icon: 'drop', xpKey: 'DRINK_WATER',
    title: 'Hydration Check', description: 'Drink water — every system needs fuel.',
  },
  {
    key: 'workout', category: 'Workout', icon: 'dumbbell', xpKey: 'WORKOUT',
    title: "Today's Training", description: 'Complete your generated workout.',
  },
  {
    key: 'nutrition', category: 'Nutrition', icon: 'target', xpKey: 'HEALTHY_MEAL',
    title: 'Fuel Right', description: 'Eat at least one balanced, healthy meal.',
  },
  {
    key: 'study', category: 'Study', icon: 'brain', xpKey: 'STUDY',
    title: 'Sharpen the Mind', description: 'Dedicate focused time to learning.',
  },
  {
    key: 'reading', category: 'Reading', icon: 'book', xpKey: 'READING',
    title: 'Read', description: 'Read something worth remembering.',
  },
  {
    key: 'recovery', category: 'Recovery', icon: 'shield', xpKey: 'MEDITATION',
    title: 'Recover', description: 'Meditate, stretch, or otherwise decompress.',
  },
  {
    key: 'night', category: 'Night', icon: 'moon', xpKey: 'SLEEP_ON_TIME',
    title: 'Shutdown Protocol', description: 'Sleep on time to protect recovery.',
  },
]);

/**
 * Skill Tree — each skill levels independently from a 0–∞ raw score.
 * `field` maps to the profile property that accumulates the raw score;
 * `missionKeys` lists which daily mission categories feed it directly.
 */
export const SKILLS = Object.freeze([
  { key: 'strength', label: 'Strength', field: 'strengthScore', icon: 'dumbbell', missionKeys: ['workout'] },
  { key: 'endurance', label: 'Endurance', field: 'enduranceScore', icon: 'flame', missionKeys: ['workout'] },
  { key: 'discipline', label: 'Discipline', field: 'disciplineScore', icon: 'shield', missionKeys: [] },
  { key: 'knowledge', label: 'Knowledge', field: 'knowledgeScore', icon: 'brain', missionKeys: ['study', 'reading'] },
  { key: 'focus', label: 'Focus', field: 'focusScore', icon: 'target', missionKeys: ['recovery'] },
  { key: 'recovery', label: 'Recovery', field: 'recoveryScore', icon: 'moon', missionKeys: ['night', 'recovery'] },
  { key: 'confidence', label: 'Confidence', field: 'confidenceScore', icon: 'star', missionKeys: [] },
  { key: 'consistency', label: 'Consistency', field: 'consistencyScore', icon: 'bolt', missionKeys: [] },
]);

/** Points added to a skill's raw score each time a feeding mission completes. */
export const SKILL_GAIN_PER_MISSION = 4;

/**
 * Achievement definitions. `check(ctx)` receives real aggregate stats
 * (never simulated) and returns true once the achievement is earned.
 * ctx: { profile, completedMissionsCount, completedWorkoutsCount,
 *        lifetimeXp, perfectWeeks, perfectMonths, firstRunDone, firstMeditationDone }
 */
export const ACHIEVEMENTS = Object.freeze([
  { key: 'first_workout', title: 'First Workout', icon: 'dumbbell', desc: 'Complete your first workout.', check: (ctx) => ctx.completedWorkoutsCount >= 1 },
  { key: 'streak_7', title: '7 Day Streak', icon: 'flame', desc: 'Maintain a 7-day streak.', check: (ctx) => ctx.profile.longestStreak >= 7 },
  { key: 'streak_30', title: '30 Day Streak', icon: 'flame', desc: 'Maintain a 30-day streak.', check: (ctx) => ctx.profile.longestStreak >= 30 },
  { key: 'missions_100', title: '100 Missions', icon: 'target', desc: 'Complete 100 missions.', check: (ctx) => ctx.completedMissionsCount >= 100 },
  { key: 'missions_500', title: '500 Missions', icon: 'target', desc: 'Complete 500 missions.', check: (ctx) => ctx.completedMissionsCount >= 500 },
  { key: 'xp_1000', title: '1,000 XP', icon: 'bolt', desc: 'Earn 1,000 lifetime XP.', check: (ctx) => ctx.lifetimeXp >= 1000 },
  { key: 'xp_10000', title: '10,000 XP', icon: 'bolt', desc: 'Earn 10,000 lifetime XP.', check: (ctx) => ctx.lifetimeXp >= 10000 },
  { key: 'first_run', title: 'First Run', icon: 'flame', desc: 'Complete your first running session.', check: (ctx) => ctx.firstRunDone },
  { key: 'first_meditation', title: 'First Meditation', icon: 'moon', desc: 'Complete your first recovery session.', check: (ctx) => ctx.firstMeditationDone },
  { key: 'perfect_week', title: 'Perfect Week', icon: 'trophy', desc: 'Complete every mission for 7 straight days.', check: (ctx) => ctx.perfectWeeks >= 1 },
  { key: 'perfect_month', title: 'Perfect Month', icon: 'trophy', desc: 'Complete every mission for 30 straight days.', check: (ctx) => ctx.perfectMonths >= 1 },
  { key: 'legend_rank', title: 'Legend Rank', icon: 'star', desc: 'Reach Legend rank.', check: (ctx) => ['LEGEND', 'MYTHIC', 'ASCEND'].includes(ctx.profile.currentRank) },
]);

/**
 * Theme unlocks (PART 2B — LEVEL ENGINE: "Unlock themes"). A theme is
 * available once the player's current rank reaches the listed rank or
 * higher, in RANKS order.
 */
export const THEME_UNLOCKS = Object.freeze([
  { key: 'default', label: 'Electric', requiresRank: 'E' },
  { key: 'midnight', label: 'Midnight', requiresRank: 'D' },
  { key: 'emerald', label: 'Emerald', requiresRank: 'C' },
  { key: 'gold', label: 'Gold', requiresRank: 'S' },
]);

export const GENDERS = Object.freeze([
  { key: 'male', label: 'Male' },
  { key: 'female', label: 'Female' },
  { key: 'other', label: 'Other' },
  { key: 'prefer_not', label: 'Prefer not to say' },
]);
