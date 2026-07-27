/**
 * ASCEND — WORKOUT ENGINE
 * Builds a personalized workout from the exercise database using the
 * player's goal, experience, and training location. Never random —
 * every choice is driven by profile data (PART 2C / PART 4).
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { exerciseService } from '../services/exerciseService.js';
import { todayISO } from '../utils/helpers.js';
import { SKILL_GAIN_PER_MISSION } from '../utils/config.js';
import { checkAndUnlockAchievements } from './achievementEngine.js';

/** Goal -> ordered category mix that makes up the day's session. */
const GOAL_CATEGORY_PLANS = {
  build_strength: ['push', 'pull', 'legs', 'core'],
  build_muscle: ['push', 'pull', 'legs', 'core'],
  lose_fat: ['cardio', 'legs', 'core', 'cardio'],
  endurance: ['cardio', 'cardio', 'legs', 'core'],
  mobility: ['mobility', 'core', 'mobility', 'legs'],
  general_fitness: ['push', 'pull', 'legs', 'cardio', 'core'],
};

/** Experience level -> multipliers applied to each exercise's base sets/reps. */
const EXPERIENCE_SCALING = {
  beginner: { sets: 0.85, reps: 0.85 },
  novice: { sets: 1, reps: 1 },
  intermediate: { sets: 1.1, reps: 1.05 },
  advanced: { sets: 1.25, reps: 1.15 },
};

/** Deterministic same-day, different-day PRNG so the workout doesn't shuffle on every re-render but does rotate daily. */
function seededShuffle(array, seed) {
  const arr = [...array];
  let s = seed;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function seedFromString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash || 1;
}

function scaleExercise(exercise, scaling) {
  return {
    ...exercise,
    sets: Math.max(1, Math.round(exercise.sets * scaling.sets)),
    reps: exercise.durationSeconds ? exercise.reps : Math.max(4, Math.round(exercise.reps * scaling.reps)),
  };
}

function resolveWorkoutType(goal) {
  const labels = {
    build_strength: 'Strength',
    build_muscle: 'Hypertrophy',
    lose_fat: 'Fat Loss Circuit',
    endurance: 'Endurance',
    mobility: 'Mobility',
    general_fitness: 'Full Body',
  };
  return labels[goal] || 'Full Body';
}

/** Builds (or returns the already-generated) workout for today. */
export async function getTodayWorkout(profile) {
  const date = todayISO();
  const id = `workout_${date}`;

  const existing = await db.get('history', id);
  if (existing) return existing;

  const workout = await generateWorkout(profile, date);
  await db.put('history', { id, type: 'workout', date, ...workout });
  return { id, type: 'workout', date, ...workout };
}

async function generateWorkout(profile, date) {
  const goal = profile.goal || 'general_fitness';
  const location = profile.workoutLocation === 'both' ? undefined : (profile.workoutLocation || undefined);
  const experience = profile.experienceLevel || 'novice';
  const scaling = EXPERIENCE_SCALING[experience] || EXPERIENCE_SCALING.novice;
  const categoryPlan = GOAL_CATEGORY_PLANS[goal] || GOAL_CATEGORY_PLANS.general_fitness;

  const allExercises = await exerciseService.getAll();
  const seed = seedFromString(`${profile.playerId || 'player'}_${date}_${goal}`);

  const picked = [];
  const usedIds = new Set();

  for (const category of categoryPlan) {
    let pool = allExercises.filter((ex) => ex.category === category
      && (!location || ex.location.includes(location) || ex.location.includes('both'))
      && !usedIds.has(ex.id));

    if (pool.length === 0) {
      pool = allExercises.filter((ex) => ex.category === category && !usedIds.has(ex.id));
    }
    if (pool.length === 0) continue;

    const shuffled = seededShuffle(pool, seed + picked.length);
    const chosen = shuffled[0];
    usedIds.add(chosen.id);
    picked.push(scaleExercise(chosen, scaling));
  }

  const totalCalories = picked.reduce((sum, ex) => sum + (ex.caloriesPerSet * ex.sets), 0);
  const totalSeconds = picked.reduce((sum, ex) => {
    const workSeconds = ex.durationSeconds ? ex.durationSeconds * ex.sets : ex.sets * ex.reps * 3.5;
    return sum + workSeconds + (ex.restSeconds * ex.sets);
  }, 0);

  return {
    workoutType: resolveWorkoutType(goal),
    location: profile.workoutLocation || 'home',
    difficulty: experience,
    exercises: picked,
    estimatedMinutes: Math.max(10, Math.round(totalSeconds / 60)),
    estimatedCalories: Math.round(totalCalories),
    status: 'available',
    completedAt: null,
  };
}

/** Marks today's workout complete and logs it to permanent history. */
export async function completeWorkout(workoutId) {
  const workout = await db.get('history', workoutId);
  if (!workout || workout.status === 'completed') return workout;

  workout.status = 'completed';
  workout.completedAt = new Date().toISOString();
  await db.put('history', workout);

  const profile = appState.profile;
  await appState.updateProfile({
    strengthScore: Math.min(1000, (profile.strengthScore ?? 0) + SKILL_GAIN_PER_MISSION),
    enduranceScore: Math.min(1000, (profile.enduranceScore ?? 0) + SKILL_GAIN_PER_MISSION),
  });

  await checkAndUnlockAchievements();
  return workout;
}
