/**
 * ASCEND — SLEEP / RECOVERY ENGINE
 * PART 6 — SLEEP RECORDS / PART 2C — RECOVERY SYSTEM. Recovery score
 * moves up or down based on how last night's actual sleep compares to
 * the player's own onboarding sleep target — not a generic 8-hour rule.
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { completeMissionByKey } from './questEngine.js';
import { todayISO } from '../utils/helpers.js';

const RECOVERY_GAIN_GOOD_SLEEP = 8;
const RECOVERY_LOSS_POOR_SLEEP = 6;

function sleepRecordIdFor(date) {
  return `sleep_${date}`;
}

export function targetSleepHours(profile) {
  const [wakeH, wakeM] = (profile.wakeTime || '06:30').split(':').map(Number);
  const [sleepH, sleepM] = (profile.sleepTime || '22:30').split(':').map(Number);
  const wakeMinutes = wakeH * 60 + wakeM;
  const sleepMinutes = sleepH * 60 + sleepM;
  const diff = (wakeMinutes - sleepMinutes + 1440) % 1440;
  return Math.round((diff / 60) * 10) / 10;
}

export async function getTodaySleep() {
  const date = todayISO();
  const existing = await db.get('history', sleepRecordIdFor(date));
  return existing || { id: sleepRecordIdFor(date), type: 'sleep', date, hours: null, quality: null };
}

/** Logs last night's sleep, adjusts recoveryScore relative to the player's own target, and completes the Night quest. */
export async function logSleep(hoursSlept, quality) {
  const date = todayISO();
  const record = { id: sleepRecordIdFor(date), type: 'sleep', date, hours: hoursSlept, quality, loggedAt: new Date().toISOString() };
  await db.put('history', record);

  const profile = appState.profile;
  const target = targetSleepHours(profile);
  const metTarget = hoursSlept >= target - 0.5;
  const goodQuality = quality === 'good' || quality === 'great';

  let recoveryDelta;
  if (metTarget && goodQuality) {
    recoveryDelta = RECOVERY_GAIN_GOOD_SLEEP;
  } else if (metTarget || goodQuality) {
    recoveryDelta = RECOVERY_GAIN_GOOD_SLEEP / 2;
  } else {
    recoveryDelta = -RECOVERY_LOSS_POOR_SLEEP;
  }

  await appState.updateProfile({
    recoveryScore: Math.max(0, Math.min(100, profile.recoveryScore + recoveryDelta)),
    energy: Math.max(0, Math.min(100, profile.energy + (recoveryDelta > 0 ? 10 : -10))),
  });

  await completeMissionByKey('night');
  return record;
}
