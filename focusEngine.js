/**
 * ASCEND — FOCUS SESSION ENGINE
 * Shared logic behind Study Mode and Reading Mode (PART_3A page list).
 * A session only counts once it crosses MIN_SESSION_MINUTES — this keeps
 * the Knowledge skill and quest completion tied to real focused time.
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { completeMissionByKey } from './questEngine.js';
import { generateId } from './idGenerator.js';
import { todayISO } from '../utils/helpers.js';
import { SKILL_GAIN_PER_MISSION } from '../utils/config.js';

const MIN_SESSION_MINUTES = 5;

const MODE_CONFIG = {
  study: { missionKey: 'study', skillField: 'knowledgeScore' },
  reading: { missionKey: 'reading', skillField: 'knowledgeScore' },
  meditation: { missionKey: 'recovery', skillField: 'focusScore' },
};

/** Logs a completed focus session and, if it meets the minimum duration, resolves quest + skill rewards. */
export async function logFocusSession(mode, minutes) {
  const config = MODE_CONFIG[mode];
  if (!config) throw new Error(`Unknown focus mode: ${mode}`);

  const date = todayISO();
  const record = {
    id: `${mode}_${date}_${generateId('sess')}`,
    type: mode,
    date,
    minutes,
    completedAt: new Date().toISOString(),
  };
  await db.put('history', record);

  let questCompleted = false;
  if (minutes >= MIN_SESSION_MINUTES) {
    const profile = appState.profile;
    const patch = {
      [config.skillField]: Math.min(1000, (profile[config.skillField] ?? 0) + SKILL_GAIN_PER_MISSION),
    };
    if (mode === 'meditation') {
      patch.recoveryScore = Math.min(100, profile.recoveryScore + 4);
    }
    await appState.updateProfile(patch);
    const result = await completeMissionByKey(config.missionKey);
    questCompleted = Boolean(result && !result.alreadyComplete);
  }

  return { record, questCompleted, minSessionMinutes: MIN_SESSION_MINUTES };
}

/** Total minutes logged today for a given mode, for display on the tracker screen. */
export async function getTodayFocusMinutes(mode) {
  const date = todayISO();
  const all = await db.getAll('history');
  return all
    .filter((r) => r.type === mode && r.date === date)
    .reduce((sum, r) => sum + r.minutes, 0);
}
