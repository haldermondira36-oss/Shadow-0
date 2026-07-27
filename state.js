/**
 * ASCEND — APPLICATION STATE
 * Single source of truth in memory, mirrored to the local database on every
 * mutation. No screen may hold its own copy of player data — always read
 * through state.get().
 */

import { db } from './db.js';
import { eventBus } from './eventBus.js';
import { todayISO } from '../utils/helpers.js';

const PROFILE_ID = 'player';
const SETTINGS_ID = 'app_settings';
const META_ID = 'app_meta';

function defaultProfile() {
  return {
    id: PROFILE_ID,
    playerId: null,
    name: '',
    age: null,
    gender: null,
    height: null,
    heightUnit: 'cm',
    weight: null,
    weightUnit: 'kg',
    goal: null,
    goals: [],
    fitnessLevel: null,
    activityLevel: null,
    experienceLevel: null,
    workoutLocation: null,
    workoutLocations: [],
    wakeTime: '06:30',
    sleepTime: '22:30',
    currentRank: 'E',
    level: 1,
    xp: 0,
    coins: 0,
    energy: 100,
    disciplineScore: 50,
    strengthScore: 0,
    enduranceScore: 0,
    knowledgeScore: 0,
    focusScore: 0,
    recoveryScore: 100,
    confidenceScore: 0,
    consistencyScore: 0,
    currentStreak: 0,
    longestStreak: 0,
    registrationDate: null,
    onboardingComplete: false,
    googleLinked: false,
    googleId: null,
    googleEmail: null,
    googleName: null,
    googlePicture: null,
  };
}

function defaultSettings() {
  return {
    id: SETTINGS_ID,
    theme: 'default',
    density: 'default',
    highContrast: false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    soundEnabled: true,
    hapticsEnabled: true,
    notificationsEnabled: false,
    language: 'en',
    units: 'metric',
  };
}

function defaultMeta() {
  return {
    id: META_ID,
    hasActivated: false,
    firstLaunchDate: null,
    lastOpenedDate: null,
    lastDailyInitDate: null,
    appVersion: '1.0.0-phase1',
  };
}

class AppState {
  constructor() {
    this.profile = null;
    this.settings = null;
    this.meta = null;
    this._hydrated = false;
  }

  async hydrate() {
    if (this._hydrated) return;

    const [storedProfile, storedSettings, storedMeta] = await Promise.all([
      db.get('profile', PROFILE_ID),
      db.get('settings', SETTINGS_ID),
      db.get('meta', META_ID),
    ]);

    this.profile = storedProfile || defaultProfile();
    this.settings = storedSettings || defaultSettings();
    this.meta = storedMeta || defaultMeta();

    // Persist defaults on very first hydration so the record exists going forward.
    await Promise.all([
      db.put('profile', this.profile),
      db.put('settings', this.settings),
      db.put('meta', this.meta),
    ]);

    this._hydrated = true;
    eventBus.emit('state:hydrated', this.snapshot());
  }

  snapshot() {
    return {
      profile: { ...this.profile },
      settings: { ...this.settings },
      meta: { ...this.meta },
    };
  }

  /** Merge-patch the player profile and persist immediately. */
  async updateProfile(patch) {
    this.profile = { ...this.profile, ...patch };
    await db.put('profile', this.profile);
    eventBus.emit('profile:updated', this.profile);
    return this.profile;
  }

  async updateSettings(patch) {
    this.settings = { ...this.settings, ...patch };
    await db.put('settings', this.settings);
    eventBus.emit('settings:updated', this.settings);
    return this.settings;
  }

  async updateMeta(patch) {
    this.meta = { ...this.meta, ...patch };
    await db.put('meta', this.meta);
    return this.meta;
  }

  isOnboarded() {
    return Boolean(this.profile?.onboardingComplete);
  }

  hasActivated() {
    return Boolean(this.meta?.hasActivated);
  }

  /** Whether the once-per-day System Initialization sequence has already run today. */
  isDailyInitDoneToday() {
    return this.meta?.lastDailyInitDate === todayISO();
  }

  async markDailyInitDone() {
    return this.updateMeta({ lastDailyInitDate: todayISO() });
  }
}

export const appState = new AppState();
