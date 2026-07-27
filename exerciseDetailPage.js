/**
 * ASCEND — EXERCISE DETAIL
 * Full detail screen for a single exercise (PART 3B — EXERCISE DETAIL /
 * PART 4 — EVERY EXERCISE MUST INCLUDE). Reads the exercise id from the
 * route params and looks it up through the Exercise Service.
 */

import { h } from '../utils/dom.js';
import { router } from '../core/router.js';
import { exerciseService } from '../services/exerciseService.js';
import { icon } from '../utils/icons.js';
import { createButton } from '../components/Button.js';

const CATEGORY_ICON = {
  push: 'dumbbell', pull: 'dumbbell', legs: 'dumbbell', core: 'target',
  cardio: 'flame', mobility: 'moon',
};

export async function renderExerciseDetail(container, params) {
  const exercise = await exerciseService.getById(params.id);

  if (!exercise) {
    container.appendChild(h('div', { class: 'page page--centered' }, [
      h('div', { class: 'empty-state' }, [
        h('div', { class: 'concept-card__title' }, 'Exercise not found'),
        createButton({ label: 'Back to Workout', variant: 'secondary', onClick: () => router.navigate('/workout') }),
      ]),
    ]));
    return;
  }

  const el = h('div', { class: 'page' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', {
        class: 'onboarding__back', 'aria-label': 'Back',
        onClick: () => router.navigate('/workout'),
      }, [icon('chevronLeft')]),
      h('div', { class: 'eyebrow' }, exercise.category.toUpperCase()),
    ]),

    h('div', { class: 'exercise-hero anim-scale', style: 'margin-top:var(--space-m);' }, [icon(CATEGORY_ICON[exercise.category] || 'star')]),

    h('h2', {}, exercise.name),
    h('p', { class: 'text-secondary', style: 'margin-top:4px;' }, exercise.description),

    h('div', { class: 'stat-pill-row', style: 'margin-top:var(--space-m);' }, [
      h('div', { class: 'stat-pill' }, [h('strong', {}, String(exercise.sets)), ' sets']),
      h('div', { class: 'stat-pill' }, exercise.durationSeconds
        ? [h('strong', {}, String(exercise.durationSeconds)), ' sec hold']
        : [h('strong', {}, String(exercise.reps)), ' reps']),
      h('div', { class: 'stat-pill' }, [h('strong', {}, String(exercise.restSeconds)), 's rest']),
      h('div', { class: 'stat-pill' }, [h('strong', {}, `+${exercise.xpReward}`), ' XP']),
    ]),

    section('Target Muscles', h('div', { class: 'row row--gap-xs', style: 'flex-wrap:wrap;' },
      [...exercise.targetMuscles, ...exercise.secondaryMuscles].map((m) => h('span', { class: 'badge badge--new' }, m)))),

    section('Preparation', h('p', { class: 'text-secondary' }, exercise.preparation)),

    section('Instructions', h('div', { class: 'stack stack--tight' },
      exercise.instructions.map((step, i) => h('div', { class: 'instruction-step' }, [
        h('div', { class: 'instruction-step__num' }, String(i + 1)),
        h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s);' }, step),
      ])))),

    section('Safety Tips', h('div', { class: 'stack stack--tight' },
      exercise.safetyTips.map((t) => tipRow('shield', t)))),

    section('Common Mistakes', h('div', { class: 'stack stack--tight' },
      exercise.commonMistakes.map((t) => tipRow('target', t)))),

    section('Advanced Tips', h('div', { class: 'stack stack--tight' },
      exercise.advancedTips.map((t) => tipRow('star', t)))),

    section('Alternative Exercises', h('div', { class: 'row row--gap-xs', style: 'flex-wrap:wrap;' },
      exercise.alternativeExercises.map((n) => h('span', { class: 'badge badge--rank' }, n)))),
  ]);

  container.appendChild(el);
}

function section(title, content) {
  return h('div', { style: 'margin-top:var(--space-l);' }, [
    h('div', { class: 'section-title' }, title),
    content,
  ]);
}

function tipRow(iconName, text) {
  return h('div', { class: 'tip-row' }, [icon(iconName), h('span', {}, text)]);
}
