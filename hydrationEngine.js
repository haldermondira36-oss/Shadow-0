/**
 * ASCEND — HYDRATION ENGINE
 * PART 2C/4 — HYDRATION. Goal is computed from real body weight (35ml per
 * kg, a standard evidence-based baseline), not a fixed number for everyone.
 */

import { db } from '../core/db.js';
import { completeMissionByKey } from './questEngine.js';
import { todayISO } from '../utils/helpers.js';

const ML_PER_KG = 35;
const DEFAULT_GOAL_ML = 2500;

export function dailyWaterGoalMl(profile) {
  if (!profile.weight) return DEFAULT_GOAL_ML;
  const kg = profile.weightUnit === 'lb' ? profile.weight * 0.4536 : profile.weight;
  return Math.round((kg * ML_PER_KG) / 50) * 50; // round to nearest 50ml
}

function waterRecordIdFor(date) {
  return `water_${date}`;
}

/** Returns today's hydration record, creating an empty one if none exists yet. */
export async function getTodayHydration() {
  const date = todayISO();
  const existing = await db.get('history', waterRecordIdFor(date));
  return existing || { id: waterRecordIdFor(date), type: 'water', date, totalMl: 0, logs: [] };
}

/** Logs a water intake amount and auto-completes the Hydration quest once the goal is met. */
export async function logWater(profile, amountMl) {
  const record = await getTodayHydration();
  record.totalMl += amountMl;
  record.logs.push({ amountMl, at: new Date().toISOString() });
  await db.put('history', record);

  const goal = dailyWaterGoalMl(profile);
  if (record.totalMl >= goal) {
    await completeMissionByKey('hydration');
  }

  return record;
}
