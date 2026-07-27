/**
 * ASCEND — NUTRITION ENGINE
 * PART 4 — NUTRITION. Calorie and protein goals are computed from the
 * player's actual body metrics (Mifflin-St Jeor BMR + activity multiplier
 * + goal adjustment), never a flat default.
 */

import { db } from '../core/db.js';
import { completeMissionByKey } from './questEngine.js';
import { todayISO } from '../utils/helpers.js';

const ACTIVITY_MULTIPLIERS = {
  sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725,
};

const GOAL_CALORIE_ADJUSTMENT = {
  lose_fat: -500, build_muscle: 250, build_strength: 150, endurance: 100, mobility: 0, general_fitness: 0,
};

const GOAL_PROTEIN_PER_KG = {
  lose_fat: 2.0, build_muscle: 2.0, build_strength: 2.0, endurance: 1.6, mobility: 1.4, general_fitness: 1.4,
};

function toKg(weight, unit) {
  return unit === 'lb' ? weight * 0.4536 : weight;
}
function toCm(height, unit) {
  return unit === 'ft' ? height * 30.48 : height;
}

/** Basal Metabolic Rate via the Mifflin-St Jeor equation. */
function bmr(profile) {
  const kg = toKg(profile.weight || 70, profile.weightUnit);
  const cm = toCm(profile.height || 170, profile.heightUnit);
  const age = profile.age || 25;
  const male = 10 * kg + 6.25 * cm - 5 * age + 5;
  const female = 10 * kg + 6.25 * cm - 5 * age - 161;
  if (profile.gender === 'male') return male;
  if (profile.gender === 'female') return female;
  return (male + female) / 2;
}

export function dailyCalorieGoal(profile) {
  const multiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel] || ACTIVITY_MULTIPLIERS.moderate;
  const tdee = bmr(profile) * multiplier;
  const adjustment = GOAL_CALORIE_ADJUSTMENT[profile.goal] ?? 0;
  return Math.max(1200, Math.round((tdee + adjustment) / 10) * 10);
}

export function dailyProteinGoal(profile) {
  const kg = toKg(profile.weight || 70, profile.weightUnit);
  const perKg = GOAL_PROTEIN_PER_KG[profile.goal] || 1.4;
  return Math.round(kg * perKg);
}

function nutritionRecordIdFor(date) {
  return `nutrition_${date}`;
}

export async function getTodayNutrition() {
  const date = todayISO();
  const existing = await db.get('history', nutritionRecordIdFor(date));
  return existing || { id: nutritionRecordIdFor(date), type: 'nutrition', date, totalCalories: 0, totalProtein: 0, meals: [] };
}

/** Logs a meal (from the database or custom) and auto-completes the Nutrition quest. */
export async function logMeal(meal) {
  const record = await getTodayNutrition();
  record.totalCalories += meal.calories;
  record.totalProtein += meal.protein;
  record.meals.push({ mealId: meal.id, name: meal.name, calories: meal.calories, protein: meal.protein, at: new Date().toISOString() });
  await db.put('history', record);

  await completeMissionByKey('nutrition');
  return record;
}
