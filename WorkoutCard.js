/**
 * ASCEND — WORKOUT CARD
 * Summarizes today's generated workout on the Dashboard and links into
 * the full Workout Center screen.
 */

import { h } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { router } from '../core/router.js';
import { soundService } from '../services/soundService.js';

export function createWorkoutCard(workout) {
  const isDone = workout.status === 'completed';

  return h('button', {
    class: 'card card--glow-accent workout-card',
    onClick: () => { soundService.cardOpen(); router.navigate('/workout'); },
  }, [
    h('div', { class: 'row row--between' }, [
      h('div', { class: 'eyebrow' }, isDone ? 'WORKOUT COMPLETE' : "TODAY'S WORKOUT"),
      icon('dumbbell'),
    ]),
    h('div', { class: 'workout-card__title' }, workout.workoutType),
    h('div', { class: 'row row--gap-m', style: 'margin-top:6px;' }, [
      h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, `${workout.exercises.length} exercises`),
      h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, `${workout.estimatedMinutes} min`),
      h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, `~${workout.estimatedCalories} kcal`),
    ]),
  ]);
}
