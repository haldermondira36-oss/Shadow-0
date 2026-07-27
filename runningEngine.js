/**
 * ASCEND — RUNNING ENGINE
 * PART 4 — RUNNING SYSTEM. Tracks real distance via the Geolocation API
 * (haversine distance between successive fixes) when available and
 * permitted. Falls back to manual distance entry on unsupported or
 * denied devices — never fakes GPS data.
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { applyXpGain } from './xpEngine.js';
import { checkAndUnlockAchievements } from './achievementEngine.js';
import { generateId } from './idGenerator.js';
import { todayISO } from '../utils/helpers.js';
import { MISSION_XP, SKILL_GAIN_PER_MISSION } from '../utils/config.js';

const EARTH_RADIUS_M = 6371000;

function haversineMeters(a, b) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isGeolocationSupported() {
  return 'geolocation' in navigator;
}

/**
 * Starts live GPS tracking. onUpdate(distanceKm) fires on every accepted
 * fix. Returns a stop() function. Points with implausible jumps (GPS
 * noise, > 12 m/s sustained) are discarded rather than added to the total.
 */
export function startGpsTracking(onUpdate, onError) {
  if (!isGeolocationSupported()) {
    onError?.(new Error('Geolocation is not supported on this device.'));
    return () => {};
  }

  let lastPoint = null;
  let lastTime = null;
  let totalMeters = 0;

  const watchId = navigator.geolocation.watchPosition(
    (position) => {
      const point = { lat: position.coords.latitude, lon: position.coords.longitude };
      const now = position.timestamp;

      if (lastPoint) {
        const meters = haversineMeters(lastPoint, point);
        const seconds = Math.max(1, (now - lastTime) / 1000);
        const speed = meters / seconds;
        if (speed < 12 && meters > 0.5) {
          totalMeters += meters;
        }
      }
      lastPoint = point;
      lastTime = now;
      onUpdate(totalMeters / 1000);
    },
    (err) => onError?.(err),
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
  );

  return () => navigator.geolocation.clearWatch(watchId);
}

/** Logs a completed run (GPS-tracked or manually entered) and resolves rewards. */
export async function logRun(distanceKm, durationSeconds, source = 'manual') {
  const profile = appState.profile;
  const paceMinPerKm = distanceKm > 0 ? (durationSeconds / 60) / distanceKm : 0;
  const kg = profile.weightUnit === 'lb' ? profile.weight * 0.4536 : (profile.weight || 70);
  const caloriesEstimate = Math.round(kg * distanceKm * 1.036);

  const record = {
    id: `running_${todayISO()}_${generateId('run')}`,
    type: 'running',
    date: todayISO(),
    distanceKm: Math.round(distanceKm * 100) / 100,
    durationSeconds,
    paceMinPerKm: Math.round(paceMinPerKm * 100) / 100,
    caloriesEstimate,
    source,
    completedAt: new Date().toISOString(),
  };
  await db.put('history', record);

  const xpResult = applyXpGain(profile, MISSION_XP.RUNNING);
  await appState.updateProfile({
    xp: xpResult.xp,
    level: xpResult.level,
    enduranceScore: Math.min(1000, (profile.enduranceScore ?? 0) + SKILL_GAIN_PER_MISSION),
  });

  const newAchievements = await checkAndUnlockAchievements();
  return { record, xpResult, newAchievements };
}
