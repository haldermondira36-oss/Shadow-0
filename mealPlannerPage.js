/**
 * ASCEND — MEAL PLANNER
 * PART_3A page list — MEAL PLANNER. Browses the real meal database and
 * logs a selection straight into today's Nutrition record.
 */

import { h } from '../utils/dom.js';
import { router } from '../core/router.js';
import { mealService } from '../services/mealService.js';
import { logMeal } from '../engines/nutritionEngine.js';
import { showToast } from '../components/Toast.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { icon } from '../utils/icons.js';

const TYPES = ['breakfast', 'lunch', 'dinner', 'snack'];

export async function renderMealPlanner(container) {
  const allMeals = await mealService.getAll();
  let activeType = 'breakfast';

  const tabsRow = h('div', { class: 'meal-type-tabs' });
  const listEl = h('div', { class: 'stack stack--tight', style: 'margin-top:var(--space-m);' });

  const tabButtons = TYPES.map((type) => {
    const btn = h('button', {
      class: 'meal-type-tab',
      'aria-pressed': String(type === activeType),
      onClick: () => {
        soundService.click();
        activeType = type;
        tabButtons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
        paintList();
      },
    }, type.charAt(0).toUpperCase() + type.slice(1));
    tabsRow.appendChild(btn);
    return btn;
  });

  function paintList() {
    listEl.innerHTML = '';
    const meals = allMeals.filter((m) => m.mealType === activeType);
    meals.forEach((meal) => {
      listEl.appendChild(h('button', { class: 'card meal-card', onClick: () => handleLog(meal) }, [
        h('div', { class: 'meal-card__body' }, [
          h('div', { class: 'meal-card__title' }, meal.name),
          h('div', { class: 'meal-card__desc' }, meal.description),
          h('div', { class: 'meal-card__macros' }, [
            h('span', { class: 'badge badge--rank' }, `${meal.calories} kcal`),
            h('span', { class: 'badge badge--success' }, `${meal.protein}g protein`),
            h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-caption); align-self:center;' }, `${meal.prepMinutes} min`),
          ]),
        ]),
        icon('chevronRight'),
      ]));
    });
  }
  paintList();

  async function handleLog(meal) {
    soundService.missionAccepted();
    hapticService.success();
    await logMeal(meal);
    showToast(`Logged: ${meal.name}`, 'success');
    router.navigate('/nutrition');
  }

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/nutrition') }, [icon('chevronLeft')]),
      h('div', { class: 'section-title' }, 'Meal Planner'),
    ]),
    h('div', { style: 'margin-top:var(--space-m);' }, [tabsRow]),
    listEl,
  ]);

  container.appendChild(el);
}
