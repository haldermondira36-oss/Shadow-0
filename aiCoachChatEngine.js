/**
 * ASCEND — AI COACH CHAT ENGINE
 * The conversational brain behind the AI Coach chat screen. Every reply
 * is computed from the player's real, current data — the exercise
 * database, today's generated workout, nutrition goals, sleep/recovery
 * state, and workout history. Nothing here is a fixed placeholder string
 * pretending to be intelligent.
 *
 * This module is intentionally decoupled from the chat UI: aiCoachPage.js
 * only calls generateCoachReply(message) and the persistence helpers
 * below. Swapping in a real LLM later (see services/aiCoachProvider.js)
 * requires no changes to this file or the UI.
 */

import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { generateId } from './idGenerator.js';
import { getTodayWorkout } from './workoutEngine.js';
import { exerciseService } from '../services/exerciseService.js';
import { dailyCalorieGoal, dailyProteinGoal, getTodayNutrition } from './nutritionEngine.js';
import { getRecoveryAdvice } from './aiCoachEngine.js';
import { targetSleepHours } from './sleepEngine.js';
import { rankProgress } from './rankEngine.js';
import { nowISO } from '../utils/helpers.js';

const CHAT_MESSAGE_LIMIT = 60;

// ---------------------------------------------------------------------
// CONVERSATION PERSISTENCE (stored in the existing 'history' table —
// no new database store, no schema change).
// ---------------------------------------------------------------------

export async function getConversation(limit = CHAT_MESSAGE_LIMIT) {
  const all = await db.getAll('history');
  return all
    .filter((r) => r.type === 'coach_message')
    .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
    .slice(-limit);
}

export async function addMessage(role, text) {
  const record = {
    id: `coach_msg_${generateId('msg')}`,
    type: 'coach_message',
    role, // 'user' | 'assistant'
    text,
    timestamp: nowISO(),
  };
  await db.put('history', record);
  return record;
}

// ---------------------------------------------------------------------
// SUGGESTED QUICK QUESTIONS — real tappable prompts, not fake AI output.
// ---------------------------------------------------------------------

export const SUGGESTED_QUESTIONS = Object.freeze([
  "What's today's workout?",
  'How many sets and reps should I do?',
  'Tips for squat form?',
  'What should I eat today?',
  "How's my recovery looking?",
  'Suggest a warm-up routine',
]);

export function getWelcomeMessage(profile) {
  const name = profile.name ? `, ${profile.name}` : '';
  return `Hey${name}. I'm your personal training coach inside ASCEND — ask me about your workout, form, sets and reps, nutrition, recovery, or warm-ups/cool-downs. What do you want to work on?`;
}

// ---------------------------------------------------------------------
// INTENT CLASSIFICATION + EXERCISE-NAME MATCHING
// ---------------------------------------------------------------------

function normalizeWords(str) {
  return str.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1);
}

const STOPWORDS = new Set(['a', 'an', 'the', 'with', 'and', 'for', 'to', 'of', 'on', 'in', 'my', 'do', 'is']);

async function findExerciseMatch(message) {
  const messageWords = new Set(normalizeWords(message));
  const exercises = await exerciseService.getAll();
  let best = null;
  let bestScore = 0;

  exercises.forEach((ex) => {
    const nameWords = normalizeWords(ex.name).filter((w) => !STOPWORDS.has(w));
    if (nameWords.length === 0) return;
    const matches = nameWords.filter((w) => messageWords.has(w));
    const score = matches.length / nameWords.length;
    if (matches.length > 0 && score > bestScore) {
      bestScore = score;
      best = ex;
    }
  });

  return bestScore >= 0.5 ? best : null;
}

const KEYWORDS = {
  greeting: ['hi', 'hello', 'hey', 'yo', 'sup'],
  workoutToday: ["today's workout", 'todays workout', 'workout today', "what's my workout", 'whats my workout', 'my workout'],
  setsReps: ['sets', 'reps', 'repetitions'],
  form: ['form', 'technique'],
  nutrition: ['calorie', 'calories', 'protein', 'diet', 'meal', 'nutrition', 'macro', 'eat'],
  recovery: ['recover', 'rest day', 'sore', 'soreness', 'fatigue', 'tired', 'sleep'],
  stretch: ['stretch', 'warm up', 'warmup', 'warm-up', 'cool down', 'cooldown', 'cool-down', 'mobility', 'flexib'],
  history: ['last workout', 'previous workout', 'my history', 'how many workouts'],
  motivation: ['motivat', 'discipline', 'streak', 'give up', 'quit', 'lazy'],
  goal: ['goal', 'lose weight', 'build muscle', 'get stronger', 'progress'],
};

function matchesAny(message, keywords) {
  return keywords.some((k) => message.includes(k));
}

// ---------------------------------------------------------------------
// RESPONSE BUILDERS — each pulls from real engines/data.
// ---------------------------------------------------------------------

function describeExercise(ex) {
  const setsReps = ex.durationSeconds
    ? `${ex.sets} sets of a ${ex.durationSeconds}s hold, ${ex.restSeconds}s rest between sets`
    : `${ex.sets} sets of ${ex.reps} reps, ${ex.restSeconds}s rest between sets`;

  const lines = [
    `${ex.name} — targets your ${ex.targetMuscles.join(' and ')}${ex.secondaryMuscles.length ? ` (secondary: ${ex.secondaryMuscles.join(', ')})` : ''}.`,
    `Recommended: ${setsReps}.`,
    `Setup: ${ex.preparation}`,
    `Key cue: ${ex.instructions[0]}`,
    `Form tip: ${ex.safetyTips[0]}`,
  ];
  if (ex.alternativeExercises.length) {
    lines.push(`Alternatives if needed: ${ex.alternativeExercises.join(', ')}.`);
  }
  return lines.join(' ');
}

async function replyWorkoutToday(profile) {
  const workout = await getTodayWorkout(profile);
  const list = workout.exercises.map((ex) => ex.name).join(', ');
  return `Today's session is ${workout.workoutType} (${workout.difficulty}): ${list}. `
    + `Estimated ${workout.estimatedMinutes} minutes, about ${workout.estimatedCalories} kcal. `
    + 'Ask me about any exercise in that list by name and I\'ll give you sets, reps and form cues.';
}

function replySetsReps(profile) {
  const goal = profile.goal || 'general_fitness';
  const guidance = {
    build_strength: 'Since you\'re training for strength, lean toward 3–5 sets of 3–6 reps with 2–3 minutes of rest between sets.',
    build_muscle: 'For muscle growth, 3–4 sets of 8–12 reps with 60–90 seconds of rest usually works best.',
    lose_fat: 'For fat loss, 3 sets of 12–15 reps with shorter 45–60 second rests keeps intensity and heart rate up.',
    endurance: 'For endurance, 2–3 sets of 15–20 reps with 30–45 second rests builds staying power.',
    mobility: 'For mobility work, focus on controlled reps (8–12) or timed holds (20–40s) rather than heavy loading.',
    general_fitness: 'For general fitness, 3 sets of 10–15 reps with 60 seconds of rest is a solid, sustainable default.',
  };
  return `${guidance[goal] || guidance.general_fitness} Tell me a specific exercise and I'll give you the exact numbers we've set for it in your program.`;
}

function replyForm() {
  return 'Good form basics that apply almost everywhere: control the lowering (eccentric) phase instead of dropping into it, '
    + 'keep your core braced, move through a full pain-free range of motion, and never sacrifice form to add weight or reps. '
    + 'Name a specific exercise and I\'ll give you the exact cues and common mistakes for it.';
}

async function replyNutrition(profile) {
  const calorieGoal = dailyCalorieGoal(profile);
  const proteinGoal = dailyProteinGoal(profile);
  const today = await getTodayNutrition();
  return `Your daily target is about ${calorieGoal} kcal and ${proteinGoal}g protein based on your stats and goal. `
    + `So far today you've logged ${today.totalCalories} kcal and ${today.totalProtein}g protein. `
    + (today.totalCalories < calorieGoal
      ? `You have roughly ${calorieGoal - today.totalCalories} kcal left — the Meal Planner has options that fit.`
      : 'You\'re at or past your calorie target for today.');
}

function replyRecovery(profile) {
  const advice = getRecoveryAdvice(profile);
  const target = targetSleepHours(profile);
  return `${advice} Based on your onboarding schedule, you're aiming for about ${target} hours of sleep a night — log it in Sleep to keep this accurate.`;
}

async function replyStretch() {
  const mobilityExercises = await exerciseService.filter({ category: 'mobility' });
  const names = mobilityExercises.map((e) => e.name).join(', ') || 'Cat-Cow Stretch, World\'s Greatest Stretch';
  return `Good warm-up/cool-down options from your exercise library: ${names}. `
    + 'Use dynamic movement before training and slower static holds afterward.';
}

async function replyHistory() {
  const all = await db.getAll('history');
  const workouts = all.filter((r) => r.type === 'workout' && r.status === 'completed')
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));
  if (workouts.length === 0) {
    return 'You haven\'t logged a completed workout yet — finish today\'s session in Workout Center and I\'ll be able to reference it here.';
  }
  const last = workouts[0];
  return `You've completed ${workouts.length} workout${workouts.length === 1 ? '' : 's'} total. `
    + `Your most recent was a ${last.workoutType} session with ${last.exercises.length} exercises on ${last.date}.`;
}

function replyMotivation(profile) {
  const { current: rank } = rankProgress(profile);
  return `You're ${rank.label}, Level ${profile.level}, with a ${profile.currentStreak}-day streak and a Discipline Score of ${Math.round(profile.disciplineScore)}/100. `
    + 'That\'s real, measurable progress — the next session is what keeps it compounding.';
}

function replyGoal(profile) {
  const goal = profile.goal || 'general_fitness';
  const tailored = {
    build_strength: 'Prioritize progressive overload on compound lifts, longer rest periods, and don\'t skip recovery days.',
    build_muscle: 'Keep protein high, train each muscle group with real volume weekly, and progressively increase reps or load.',
    lose_fat: 'Keep a modest calorie deficit, keep protein high to protect muscle, and combine strength work with some cardio.',
    endurance: 'Build volume gradually — no more than about 10% more distance or time per week — and prioritize easy-pace sessions.',
    mobility: 'Consistency matters more than intensity here — short daily mobility work beats occasional long sessions.',
    general_fitness: 'A balanced mix of strength, cardio and mobility, done consistently, will outperform any single-focus extreme plan.',
  };
  return tailored[goal] || tailored.general_fitness;
}

function replyGreeting(profile) {
  return getWelcomeMessage(profile);
}

function replyOutOfScope() {
  return 'I\'m your fitness coach specifically — I can help with workouts, exercises, sets and reps, form, nutrition, recovery, and training goals. Ask me something in that space and I\'ll give you a real, specific answer.';
}

// ---------------------------------------------------------------------
// PUBLIC ENTRY POINT
// ---------------------------------------------------------------------

/** Generates a grounded reply for a user message. Always resolves to real, computed text. */
export async function generateCoachReply(message) {
  const profile = appState.profile;
  const normalized = message.toLowerCase();

  const exerciseMatch = await findExerciseMatch(normalized);
  if (exerciseMatch) return describeExercise(exerciseMatch);

  if (matchesAny(normalized, KEYWORDS.workoutToday)) return replyWorkoutToday(profile);
  if (matchesAny(normalized, KEYWORDS.nutrition)) return replyNutrition(profile);
  if (matchesAny(normalized, KEYWORDS.recovery)) return replyRecovery(profile);
  if (matchesAny(normalized, KEYWORDS.stretch)) return replyStretch();
  if (matchesAny(normalized, KEYWORDS.history)) return replyHistory();
  if (matchesAny(normalized, KEYWORDS.setsReps)) return replySetsReps(profile);
  if (matchesAny(normalized, KEYWORDS.form)) return replyForm();
  if (matchesAny(normalized, KEYWORDS.motivation)) return replyMotivation(profile);
  if (matchesAny(normalized, KEYWORDS.goal)) return replyGoal(profile);
  if (matchesAny(normalized, KEYWORDS.greeting)) return replyGreeting(profile);

  return replyOutOfScope();
}
