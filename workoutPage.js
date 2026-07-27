/**
 * ASCEND — WORKOUT CENTER
 * Displays today's Workout-Engine-generated session and lets the player
 * step into each Exercise Detail screen or mark the session complete
 * (PART 3B — WORKOUT SCREEN).
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { getTodayWorkout, completeWorkout } from '../engines/workoutEngine.js';
import { completeMission, getTodayMissions } from '../engines/questEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { createButton } from '../components/Button.js';
import { showToast } from '../components/Toast.js';
import { soundService } from '../services/soundService.js';
import { icon } from '../utils/icons.js';

export async function renderWorkout(container) {
  const profile = appState.profile;
  const workout = await getTodayWorkout(profile);
  const isDone = workout.status === 'completed';

  const exerciseList = h('div', { class: 'stack stack--tight', style: 'margin-top:var(--space-m);' },
    workout.exercises.map((ex, i) => h('button', {
      class: 'card exercise-row',
      style: 'width:100%;',
      onClick: () => { soundService.click(); router.navigate('/exercise', { id: ex.id }); },
    }, [
      h('div', { class: 'exercise-row__index' }, String(i + 1)),
      h('div', { class: 'exercise-row__body' }, [
        h('div', { class: 'exercise-row__title' }, ex.name),
        h('div', { class: 'exercise-row__meta' },
          ex.durationSeconds
            ? `${ex.sets} × ${ex.durationSeconds}s hold · ${ex.restSeconds}s rest`
            : `${ex.sets} × ${ex.reps} reps · ${ex.restSeconds}s rest`),
      ]),
      h('span', { class: 'exercise-row__chevron' }, [icon('chevronRight')]),
    ])));

  const actionArea = h('div', { style: 'margin-top:var(--space-l);' });

  function renderAction() {
    actionArea.innerHTML = '';
    if (isDone) {
      actionArea.appendChild(h('div', { class: 'card', style: 'text-align:center;' }, [
        icon('check', 'concept-card__icon'),
        h('div', { class: 'concept-card__title', style: 'margin-top:6px;' }, 'Workout Complete'),
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, 'Logged to your permanent history.'),
      ]));
      return;
    }
    actionArea.appendChild(createButton({
      label: 'Complete Workout',
      variant: 'primary',
      block: true,
      onClick: async () => {
        soundService.workoutStart();
        await completeWorkout(workout.id);

        const missions = await getTodayMissions();
        const workoutMission = missions.find((m) => m.key === 'workout');
        if (workoutMission && workoutMission.status !== 'completed') {
          await completeMission(workoutMission.id);
        }

        soundService.missionCompleted();
        showToast('Workout logged. Strong work.', 'success');
        router.replace('/workout');
      },
    }));
  }
  renderAction();

  const el = h('div', { class: 'page page--with-nav' }, [
    createTopBar(profile, { title: 'Workout Center' }),

    h('div', { class: 'card card--glow-accent anim-rise', style: 'margin-top:var(--space-m);' }, [
      h('div', { class: 'eyebrow' }, workout.difficulty.toUpperCase()),
      h('div', { style: 'font-family:var(--font-display); font-size:1.5rem; font-weight:700; margin-top:2px;' }, workout.workoutType),
      h('div', { class: 'stat-pill-row', style: 'margin-top:var(--space-s);' }, [
        h('div', { class: 'stat-pill' }, [icon('dumbbell'), h('strong', {}, String(workout.exercises.length)), ' exercises']),
        h('div', { class: 'stat-pill' }, [icon('clock'), h('strong', {}, String(workout.estimatedMinutes)), ' min']),
        h('div', { class: 'stat-pill' }, [icon('flame'), h('strong', {}, `~${workout.estimatedCalories}`), ' kcal']),
      ]),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Exercises')]),
    exerciseList,
    actionArea,
  ]);

  container.appendChild(el);
}
