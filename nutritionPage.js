/**
 * ASCEND — NUTRITION SCREEN
 * PART 3B — NUTRITION. Goals computed from real body metrics via the
 * Nutrition Engine; totals reflect meals actually logged today.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { getTodayNutrition, dailyCalorieGoal, dailyProteinGoal } from '../engines/nutritionEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { createButton } from '../components/Button.js';
import { icon } from '../utils/icons.js';

export async function renderNutrition(container) {
  const profile = appState.profile;
  const record = await getTodayNutrition();
  const calorieGoal = dailyCalorieGoal(profile);
  const proteinGoal = dailyProteinGoal(profile);

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Nutrition' })]),
    ]),

    h('div', { class: 'macro-row anim-rise', style: 'margin-top:var(--space-m);' }, [
      h('div', { class: 'macro-card' }, [
        h('div', { class: 'macro-card__value' }, `${record.totalCalories}`),
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, `/ ${calorieGoal} kcal`),
      ]),
      h('div', { class: 'macro-card' }, [
        h('div', { class: 'macro-card__value' }, `${record.totalProtein}g`),
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, `/ ${proteinGoal}g protein`),
      ]),
    ]),

    h('div', { class: 'bar', style: 'margin-top:var(--space-s);' }, [
      h('div', { class: 'bar__fill', style: `width:${Math.min(100, Math.round((record.totalCalories / calorieGoal) * 100))}%;` }),
    ]),

    h('div', { style: 'margin-top:var(--space-l);' }, [
      createButton({
        label: 'Log a Meal', variant: 'primary', block: true,
        onClick: () => router.navigate('/meal-planner'),
      }),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, "Today's Meals")]),
    record.meals.length === 0
      ? h('div', { class: 'empty-state card' }, [
        icon('target', 'empty-state__icon'),
        h('div', { class: 'concept-card__title' }, 'No meals logged yet'),
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, 'Log your first meal to start tracking today.'),
      ])
      : h('div', { class: 'stack stack--tight' }, [...record.meals].reverse().map((m) => h('div', { class: 'card' }, [
        h('div', { class: 'row row--between' }, [
          h('span', { class: 'concept-card__title' }, m.name),
          h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
        ]),
        h('div', { class: 'row row--gap-s', style: 'margin-top:4px;' }, [
          h('span', { class: 'badge badge--rank' }, `${m.calories} kcal`),
          h('span', { class: 'badge badge--success' }, `${m.protein}g protein`),
        ]),
      ]))),
  ]);

  container.appendChild(el);
}
