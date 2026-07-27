/**
 * ASCEND — STORAGE SERVICE
 * Higher-level operations on top of the database layer: full-state export
 * for backup, import/restore, and a safe progress reset. Lays the
 * groundwork for future cloud backup (see PART 6 — BACKUP).
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';

const STORES_TO_BACKUP = ['profile', 'settings', 'missions', 'quests', 'workouts', 'history', 'achievements', 'meta'];

export const storageService = {
  async exportBackup() {
    const data = {};
    for (const store of STORES_TO_BACKUP) {
      data[store] = await db.getAll(store);
    }
    return {
      appVersion: appState.meta?.appVersion || '1.0.0-phase1',
      exportedAt: new Date().toISOString(),
      data,
    };
  },

  async downloadBackup() {
    const backup = await this.exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ascend-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  async importBackup(json) {
    if (!json || typeof json !== 'object' || !json.data) {
      throw new Error('Invalid backup file.');
    }
    for (const store of STORES_TO_BACKUP) {
      const records = json.data[store];
      if (Array.isArray(records)) {
        for (const record of records) {
          if (record && typeof record.id !== 'undefined') {
            await db.put(store, record);
          }
        }
      }
    }
    return true;
  },

  async resetAllProgress() {
    await db.clearAll();
    appState._hydrated = false;
    await appState.hydrate();
  },
};
