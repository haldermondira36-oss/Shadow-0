/**
 * ASCEND — AI COACH ENGINE
 * A deterministic, rule-based expert system — not a black box. Every
 * message is selected from real conditions in the player's actual data
 * (streak, discipline, recovery, mission completion), never fabricated
 * or random for its own sake (PART 5 — AI COACH).
 */

import { db } from '../core/db.js';
import { missionCompletionRate } from './questEngine.js';
import { todayISO } from '../utils/helpers.js';

function seedFromStringAdvice(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  return hash || 1;
}

/** Deterministic-but-rotating pick: same day always picks the same line, next day rotates. */
function pick(lines, seedKey) {
  const seed = seedFromStringAdvice(seedKey + todayISO());
  return lines[seed % lines.length];
}

const LOW_ENERGY_LINES = [
  'Energy is low. A lighter session today protects tomorrow\u2019s progress.',
  'Your recovery score is asking for a slower day — listen to it.',
  'Push less today, recover more. The gains compound either way.',
];

const HIGH_DISCIPLINE_LINES = [
  'Discipline score is strong. This is where real transformation compounds.',
  'You\u2019re operating at a high level of consistency. Keep the standard.',
  'Your consistency is outperforming most people who start this journey.',
];

const STREAK_AT_RISK_LINES = [
  'Your streak is on the line today. One completed mission keeps it alive.',
  'Don\u2019t let today break the chain — even one mission counts.',
];

const MISSED_MISSIONS_LINES = [
  'A few missions slipped yesterday. Today is a clean reset, not a failure.',
  'Progress isn\u2019t linear. Pick back up — the System doesn\u2019t punish, it adapts.',
];

const STRONG_DAY_LINES = [
  'Every mission cleared. This is what disciplined progress looks like.',
  'Full completion today. Your future self is already thanking you.',
];

const NEUTRAL_LINES = [
  'Small, consistent actions are what actually move the needle.',
  'Show up today. That\u2019s the entire strategy.',
  'The System is tracking real progress — not perfection, just motion.',
];

/** Primary daily advice line shown on the Dashboard / AI Coach screen. */
export function getDailyAdvice(profile, missions) {
  const rate = missionCompletionRate(missions);
  const remaining = missions.filter((m) => m.status !== 'completed').length;

  if (profile.recoveryScore < 40 || profile.energy < 30) return pick(LOW_ENERGY_LINES, 'low_energy');
  if (rate === 1 && missions.length) return pick(STRONG_DAY_LINES, 'strong_day');
  if (profile.disciplineScore >= 80) return pick(HIGH_DISCIPLINE_LINES, 'high_discipline');
  if (profile.currentStreak >= 1 && remaining > 0 && new Date().getHours() >= 18) return pick(STREAK_AT_RISK_LINES, 'streak_risk');
  if (profile.disciplineScore < 40) return pick(MISSED_MISSIONS_LINES, 'missed');
  return pick(NEUTRAL_LINES, 'neutral');
}

/** Recovery-specific guidance based on recovery/energy scores. */
export function getRecoveryAdvice(profile) {
  if (profile.recoveryScore < 35) {
    return 'Recovery is critically low. Prioritize sleep tonight and consider a rest day before your next workout.';
  }
  if (profile.recoveryScore < 65) {
    return 'Recovery is moderate. A lighter session or extra stretching today would help you rebound faster.';
  }
  return 'Recovery is solid. You\u2019re cleared for a full-intensity session today.';
}

/** Short commentary on today\u2019s generated workout, grounded in real profile state. */
export function getWorkoutRecommendationText(profile, workout) {
  if (profile.recoveryScore < 40) {
    return `Recovery is low, so today's ${workout.workoutType} session was scaled toward lower intensity.`;
  }
  if (profile.currentStreak >= 7) {
    return `${profile.currentStreak} days of consistency — today's ${workout.workoutType} session reflects your progression.`;
  }
  return `Based on your ${profile.experienceLevel || 'current'} experience level and ${profile.goal?.replace('_', ' ') || 'general fitness'} goal, here's today's ${workout.workoutType} session.`;
}

/** Builds the end-of-day summary (PART 5 — AI REVIEW SYSTEM). Computed on demand, always from real data. */
export async function getDailySummary(profile) {
  const date = todayISO();
  const missions = (await db.getAll('missions')).filter((m) => m.date === date);
  const history = await db.getAll('history');
  const workout = history.find((h) => h.id === `workout_${date}`);

  return {
    date,
    completedMissions: missions.filter((m) => m.status === 'completed').length,
    totalMissions: missions.length,
    missedMissions: missions.filter((m) => m.status === 'skipped' || m.status === 'expired').length,
    xpEarned: missions.filter((m) => m.status === 'completed').reduce((s, m) => s + m.xp, 0),
    coinsEarned: missions.filter((m) => m.status === 'completed').reduce((s, m) => s + m.coins, 0),
    workoutCompleted: Boolean(workout && workout.status === 'completed'),
    disciplineScore: profile.disciplineScore,
  };
}

/** Weekly review aggregating the last 7 calendar days of real mission data. */
export async function getWeeklyReview(profile) {
  return buildPeriodReview(profile, 7);
}

/** Monthly review aggregating the last 30 calendar days of real mission data. */
export async function getMonthlyReview(profile) {
  return buildPeriodReview(profile, 30);
}

async function buildPeriodReview(profile, days) {
  const allMissions = await db.getAll('missions');
  const allHistory = await db.getAll('history');
  const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);

  const periodMissions = allMissions.filter((m) => m.date >= cutoff);
  const byDate = {};
  periodMissions.forEach((m) => {
    if (!byDate[m.date]) byDate[m.date] = { total: 0, completed: 0 };
    byDate[m.date].total += 1;
    if (m.status === 'completed') byDate[m.date].completed += 1;
  });

  let bestDay = null;
  let weakestDay = null;
  Object.entries(byDate).forEach(([date, stats]) => {
    const rate = stats.total ? stats.completed / stats.total : 0;
    if (!bestDay || rate > bestDay.rate) bestDay = { date, rate };
    if (!weakestDay || rate < weakestDay.rate) weakestDay = { date, rate };
  });

  const workoutsInPeriod = allHistory.filter((h) => h.type === 'workout' && h.status === 'completed' && h.date >= cutoff);
  const totalMissions = periodMissions.length;
  const completedMissions = periodMissions.filter((m) => m.status === 'completed').length;
  const consistency = totalMissions ? completedMissions / totalMissions : 0;

  return {
    days,
    bestDay,
    weakestDay,
    workoutsCompleted: workoutsInPeriod.length,
    totalMissions,
    completedMissions,
    consistency,
    xpEarned: periodMissions.filter((m) => m.status === 'completed').reduce((s, m) => s + m.xp, 0),
    suggestion: consistency >= 0.8
      ? 'Consistency is excellent — consider increasing workout difficulty next period.'
      : consistency >= 0.5
        ? 'Solid baseline. Focus on closing out missions you start.'
        : 'Start with one non-negotiable mission per day and build from there.',
  };
}
