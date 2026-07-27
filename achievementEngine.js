/**
 * ASCEND — ACHIEVEMENT ENGINE
 * Evaluates ACHIEVEMENTS against real, persisted aggregate stats. Never
 * simulates progress — every unlock is backed by actual history records.
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { eventBus } from '../core/eventBus.js';
import { cumulativeXpForLevel } from './xpEngine.js';
import { ACHIEVEMENTS } from '../utils/config.js';

const CONFIDENCE_GAIN_PER_ACHIEVEMENT = 8;

async function buildContext() {
  const [missions, history, achievements] = await Promise.all([
    db.getAll('missions'),
    db.getAll('history'),
    db.getAll('achievements'),
  ]);

  const profile = appState.profile;
  const completedMissions = missions.filter((m) => m.status === 'completed');
  const completedWorkouts = history.filter((h) => h.type === 'workout' && h.status === 'completed');
  const lifetimeXp = cumulativeXpForLevel(profile.level) + profile.xp;

  const { perfectWeeks, perfectMonths } = computePerfectStreaks(missions);

  return {
    profile,
    completedMissionsCount: completedMissions.length,
    completedWorkoutsCount: completedWorkouts.length,
    lifetimeXp,
    perfectWeeks,
    perfectMonths,
    firstRunDone: history.some((h) => h.type === 'running') || completedWorkouts.some((w) => (w.workoutType || '').toLowerCase().includes('endurance') || (w.exercises || []).some((e) => e.category === 'cardio')),
    firstMeditationDone: completedMissions.some((m) => m.key === 'recovery'),
    unlockedKeys: new Set(achievements.map((a) => a.id)),
  };
}

/** Counts consecutive calendar days where every generated mission that day was completed. */
function computePerfectStreaks(missions) {
  const byDate = {};
  missions.forEach((m) => {
    if (!byDate[m.date]) byDate[m.date] = [];
    byDate[m.date].push(m);
  });

  const perfectDates = Object.keys(byDate)
    .filter((date) => byDate[date].length > 0 && byDate[date].every((m) => m.status === 'completed'))
    .sort();

  let longestRun = 0;
  let currentRun = 0;
  let prevDate = null;

  perfectDates.forEach((date) => {
    const isConsecutive = prevDate && (new Date(date) - new Date(prevDate)) === 86400000;
    currentRun = isConsecutive ? currentRun + 1 : 1;
    longestRun = Math.max(longestRun, currentRun);
    prevDate = date;
  });

  return {
    perfectWeeks: longestRun >= 7 ? 1 : 0,
    perfectMonths: longestRun >= 30 ? 1 : 0,
  };
}

/** Checks every achievement definition and persists any newly-earned ones. */
export async function checkAndUnlockAchievements() {
  const ctx = await buildContext();
  const newlyUnlocked = [];

  for (const def of ACHIEVEMENTS) {
    if (ctx.unlockedKeys.has(def.key)) continue;
    if (def.check(ctx)) {
      const record = { id: def.key, key: def.key, unlockedAt: new Date().toISOString() };
      await db.put('achievements', record);
      newlyUnlocked.push(def);
    }
  }

  if (newlyUnlocked.length > 0) {
    const gain = newlyUnlocked.length * CONFIDENCE_GAIN_PER_ACHIEVEMENT;
    await appState.updateProfile({
      confidenceScore: Math.min(1000, (appState.profile.confidenceScore ?? 0) + gain),
    });
    newlyUnlocked.forEach((def) => eventBus.emit('achievement:unlocked', def));
  }

  return newlyUnlocked;
}

/** Returns every achievement definition annotated with its unlocked state, for the Achievements screen. */
export async function getAllAchievementsWithStatus() {
  const unlocked = await db.getAll('achievements');
  const unlockedMap = new Map(unlocked.map((a) => [a.key, a]));
  return ACHIEVEMENTS.map((def) => ({
    ...def,
    unlocked: unlockedMap.has(def.key),
    unlockedAt: unlockedMap.get(def.key)?.unlockedAt || null,
  }));
}
