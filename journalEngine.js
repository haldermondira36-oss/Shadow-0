/**
 * ASCEND — JOURNAL ENGINE
 * PART 2B — MISSION_XP.JOURNAL / PART_3A page list. Entries are private,
 * local-only, and stored newest-first for the Journal screen.
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { applyXpGain } from './xpEngine.js';
import { generateId } from './idGenerator.js';
import { todayISO, nowISO } from '../utils/helpers.js';
import { MISSION_XP } from '../utils/config.js';

const MOODS = Object.freeze(['great', 'good', 'okay', 'low', 'rough']);

export function getMoods() {
  return MOODS;
}

/** Adds a journal entry, awards standard Journal XP, and persists immediately. */
export async function addJournalEntry(text, mood) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Journal entry cannot be empty.');

  const entry = {
    id: `journal_${generateId('entry')}`,
    type: 'journal',
    date: todayISO(),
    text: trimmed,
    mood: MOODS.includes(mood) ? mood : 'okay',
    createdAt: nowISO(),
  };
  await db.put('history', entry);

  const profile = appState.profile;
  const xpResult = applyXpGain(profile, MISSION_XP.JOURNAL);
  await appState.updateProfile({ xp: xpResult.xp, level: xpResult.level });

  return { entry, xpResult };
}

/** Returns all journal entries, most recent first. */
export async function getJournalEntries() {
  const all = await db.getAll('history');
  return all
    .filter((r) => r.type === 'journal')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function deleteJournalEntry(id) {
  await db.delete('history', id);
}
