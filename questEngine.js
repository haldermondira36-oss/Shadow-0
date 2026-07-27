/**
 * ASCEND — QUEST / MISSION ENGINE
 * Generates the day's missions from QUEST_TEMPLATES, persists them, and
 * resolves completion into XP, coins, discipline and streak changes.
 * This is the single place mission state may be mutated.
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { eventBus } from '../core/eventBus.js';
import { applyXpGain } from './xpEngine.js';
import { resolveRank } from './rankEngine.js';
import { registerDailyActivity } from './streakEngine.js';
import { checkAndUnlockAchievements } from './achievementEngine.js';
import { todayISO } from '../utils/helpers.js';
import { QUEST_TEMPLATES, MISSION_XP, MISSION_STATUS, SKILLS, SKILL_GAIN_PER_MISSION } from '../utils/config.js';

const COINS_PER_MISSION = 5;
const DISCIPLINE_GAIN = 2;
const DISCIPLINE_LOSS = 3;

function missionIdFor(date, key) {
  return `mission_${date}_${key}`;
}

/** Returns today's missions, generating and persisting them if this is the first check today. */
export async function getTodayMissions() {
  const date = todayISO();
  const all = await db.getAll('missions');
  let todays = all.filter((m) => m.date === date);

  if (todays.length === 0) {
    todays = QUEST_TEMPLATES.map((tpl) => ({
      id: missionIdFor(date, tpl.key),
      date,
      key: tpl.key,
      category: tpl.category,
      title: tpl.title,
      description: tpl.description,
      icon: tpl.icon,
      xp: MISSION_XP[tpl.xpKey] ?? MISSION_XP.CUSTOM_MISSION_DEFAULT,
      coins: COINS_PER_MISSION,
      status: MISSION_STATUS.AVAILABLE,
      completedAt: null,
    }));
    await Promise.all(todays.map((m) => db.put('missions', m)));
    eventBus.emit('missions:generated', todays);
  }

  return todays.sort((a, b) => a.key.localeCompare(b.key));
}

/** Marks a mission complete and resolves all downstream rewards. */
export async function completeMission(missionId) {
  const mission = await db.get('missions', missionId);
  if (!mission) throw new Error(`Mission ${missionId} not found`);
  if (mission.status === MISSION_STATUS.COMPLETED) {
    return { alreadyComplete: true, mission };
  }

  mission.status = MISSION_STATUS.COMPLETED;
  mission.completedAt = new Date().toISOString();
  await db.put('missions', mission);

  const profile = appState.profile;
  const xpResult = applyXpGain(profile, mission.xp);
  const streakResult = registerDailyActivity(profile);

  const patch = {
    xp: xpResult.xp,
    level: xpResult.level,
    coins: profile.coins + mission.coins,
    disciplineScore: Math.min(100, profile.disciplineScore + DISCIPLINE_GAIN),
    ...streakResult.patch,
    ...(streakResult.changed ? { consistencyScore: Math.min(1000, (profile.consistencyScore ?? 0) + SKILL_GAIN_PER_MISSION) } : {}),
    ...skillGainsForMission(profile, mission.key),
  };

  const projectedProfile = { ...profile, ...patch };
  const newRank = resolveRank(projectedProfile);
  const rankChanged = newRank.key !== profile.currentRank;
  if (rankChanged) patch.currentRank = newRank.key;

  await appState.updateProfile(patch);

  eventBus.emit('mission:completed', { mission, xpResult, streakResult });
  if (xpResult.leveledUp) {
    eventBus.emit('player:levelUp', xpResult);
  }
  if (rankChanged) {
    eventBus.emit('rank:up', newRank);
    await db.put('history', {
      id: `rank_${newRank.key}_${Date.now()}`,
      type: 'rank',
      date: todayISO(),
      rankKey: newRank.key,
      rankLabel: newRank.label,
      achievedAt: new Date().toISOString(),
    });
  }

  await checkAndUnlockAchievements();

  return { alreadyComplete: false, mission, xpResult, streakResult };
}

/** Awards small skill-tree gains for the mission categories that feed each skill. */
function skillGainsForMission(profile, missionKey) {
  const patch = {};
  SKILLS.forEach((skill) => {
    if (skill.missionKeys.includes(missionKey)) {
      const current = profile[skill.field] ?? 0;
      patch[skill.field] = Math.min(1000, current + SKILL_GAIN_PER_MISSION);
    }
  });
  return patch;
}

/** Marks a mission skipped — applies a small, recoverable discipline penalty only. */
export async function skipMission(missionId) {
  const mission = await db.get('missions', missionId);
  if (!mission || mission.status === MISSION_STATUS.COMPLETED) return null;

  mission.status = MISSION_STATUS.SKIPPED;
  await db.put('missions', mission);

  const profile = appState.profile;
  await appState.updateProfile({
    disciplineScore: Math.max(0, profile.disciplineScore - DISCIPLINE_LOSS),
  });

  eventBus.emit('mission:skipped', { mission });
  return mission;
}

/** Completion fraction (0–1) for today, used for the dashboard's daily-progress ring. */
export function missionCompletionRate(missions) {
  if (!missions.length) return 0;
  const done = missions.filter((m) => m.status === MISSION_STATUS.COMPLETED).length;
  return done / missions.length;
}

/**
 * Completes today's mission for a given category key (e.g. 'hydration',
 * 'nutrition', 'night', 'study', 'reading') if it exists and isn't already
 * done. Used by feature screens (Hydration, Nutrition, Sleep, Study,
 * Reading) so logging a real action automatically clears the matching
 * quest instead of requiring a duplicate manual tap.
 */
export async function completeMissionByKey(key) {
  const missions = await getTodayMissions();
  const mission = missions.find((m) => m.key === key);
  if (!mission || mission.status === MISSION_STATUS.COMPLETED) return null;
  return completeMission(mission.id);
}
