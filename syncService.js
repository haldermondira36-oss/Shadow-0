/**
 * ASCEND — CLOUD SYNC SERVICE
 * Syncs the local backup (see storageService.exportBackup/importBackup)
 * to a configurable backend, associated with the signed-in Google
 * account. Requires window.ASCEND_SYNC_CONFIG = { endpoint, apiKey? } to
 * point at a real backend — without it, every call below honestly
 * reports { synced: false, reason: 'not_configured' } rather than
 * pretending progress was uploaded anywhere.
 *
 * The backend is expected to verify the forwarded Google ID token's
 * signature server-side before trusting the associated googleId — this
 * client only forwards the token, it does not (and cannot securely)
 * verify it.
 */

import { appState } from '../core/state.js';
import { storageService } from './storageService.js';
import { googleAuthService } from './googleAuthService.js';

function isConfigured() {
  return typeof window !== 'undefined' && Boolean(window.ASCEND_SYNC_CONFIG?.endpoint);
}

function authHeaders() {
  const apiKey = window.ASCEND_SYNC_CONFIG?.apiKey;
  return apiKey ? { Authorization: `Bearer ${apiKey}` } : {};
}

export const syncService = {
  isConfigured,

  isReady() {
    return isConfigured() && Boolean(appState.profile.googleLinked);
  },

  /** Uploads the current local backup to the backend for this Google account. */
  async pushProgress() {
    if (!isConfigured()) return { synced: false, reason: 'not_configured' };
    if (!appState.profile.googleLinked) return { synced: false, reason: 'not_signed_in' };

    const idToken = googleAuthService.getIdToken();
    const backup = await storageService.exportBackup();
    const { endpoint } = window.ASCEND_SYNC_CONFIG;

    try {
      const res = await fetch(`${endpoint.replace(/\/$/, '')}/sync/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ googleId: appState.profile.googleId, idToken, backup }),
      });
      if (!res.ok) throw new Error(`Sync push failed: ${res.status}`);
      return { synced: true };
    } catch (err) {
      console.warn('[ASCEND] Cloud sync push failed — progress remains safe locally.', err);
      return { synced: false, reason: 'network_error' };
    }
  },

  /** Downloads and merges the backend's copy of this account's progress, if any. */
  async pullProgress() {
    if (!isConfigured()) return { synced: false, reason: 'not_configured' };
    if (!appState.profile.googleLinked) return { synced: false, reason: 'not_signed_in' };

    const idToken = googleAuthService.getIdToken();
    const { endpoint } = window.ASCEND_SYNC_CONFIG;

    try {
      const url = `${endpoint.replace(/\/$/, '')}/sync/pull?googleId=${encodeURIComponent(appState.profile.googleId)}`;
      const res = await fetch(url, { headers: { ...authHeaders(), ...(idToken ? { 'X-Id-Token': idToken } : {}) } });
      if (!res.ok) throw new Error(`Sync pull failed: ${res.status}`);
      const data = await res.json();
      if (data?.backup) {
        await storageService.importBackup(data.backup);
        return { synced: true, restored: true };
      }
      return { synced: true, restored: false };
    } catch (err) {
      console.warn('[ASCEND] Cloud sync pull failed — continuing with local progress.', err);
      return { synced: false, reason: 'network_error' };
    }
  },
};
