/**
 * ASCEND — FOCUS TIMER PAGE FACTORY
 * Shared implementation behind Study Mode and Reading Mode (PART_3A page
 * list). A real running timer — start, pause, resume, complete — logs
 * actual elapsed minutes through focusEngine, not a fixed guess.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { logFocusSession, getTodayFocusMinutes } from '../engines/focusEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { createButton } from '../components/Button.js';
import { showToast } from '../components/Toast.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { icon } from '../utils/icons.js';

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function createFocusSessionRenderer(mode, title, iconName) {
  return async function renderFocusPage(container) {
    const profile = appState.profile;
    const todayMinutes = await getTodayFocusMinutes(mode);

    let seconds = 0;
    let running = false;
    let intervalId = null;

    const timeEl = h('div', { class: 'timer-display__value' }, '00:00');
    const startBtn = createButton({ label: 'Start', variant: 'primary', onClick: () => toggle() });
    const completeBtn = createButton({
      label: 'Complete Session', variant: 'secondary', onClick: () => finish(), disabled: true,
    });

    function tick() {
      seconds += 1;
      timeEl.textContent = formatTime(seconds);
    }

    function toggle() {
      soundService.click();
      hapticService.tap();
      if (running) {
        clearInterval(intervalId);
        running = false;
        startBtn.querySelector('span').textContent = 'Resume';
        soundService.click();
      } else {
        intervalId = setInterval(tick, 1000);
        running = true;
        startBtn.querySelector('span').textContent = 'Pause';
        completeBtn.disabled = false;
        soundService.workoutStart();
      }
    }

    async function finish() {
      if (running) clearInterval(intervalId);
      const minutes = Math.max(1, Math.round(seconds / 60));
      const result = await logFocusSession(mode, minutes);
      soundService.missionCompleted();
      hapticService.success();
      showToast(
        result.questCompleted ? `${minutes} min logged — quest complete!` : `${minutes} min logged.`,
        'success',
      );
      router.navigate('/dashboard');
    }

    const el = h('div', { class: 'page page--with-nav' }, [
      h('div', { class: 'row row--gap-s' }, [
        h('button', {
          class: 'onboarding__back', 'aria-label': 'Back',
          onClick: () => { if (intervalId) clearInterval(intervalId); router.navigate('/dashboard'); },
        }, [icon('chevronLeft')]),
        h('div', { style: 'flex:1;' }, [createTopBar(profile, { title })]),
      ]),

      h('div', { class: 'card', style: 'margin-top:var(--space-m); text-align:center;' }, [
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, `${todayMinutes} min logged today`),
      ]),

      h('div', { class: 'timer-display' }, [
        icon(iconName),
        timeEl,
      ]),

      h('div', { class: 'timer-controls' }, [startBtn, completeBtn]),
    ]);

    container.appendChild(el);

    return () => { if (intervalId) clearInterval(intervalId); };
  };
}
