/**
 * ASCEND — RUNNING MODE
 * PART 4 — RUNNING SYSTEM / PART_3A page list. Uses real GPS tracking via
 * the Geolocation API when available and permitted; falls back to manual
 * distance entry rather than ever fabricating a distance.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { startGpsTracking, logRun, isGeolocationSupported } from '../engines/runningEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { createButton } from '../components/Button.js';
import { showToast } from '../components/Toast.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { icon } from '../utils/icons.js';

function formatRunTime(totalSeconds) {
  const h2 = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return h2 > 0 ? `${h2}:${m}:${s}` : `${m}:${s}`;
}

export async function renderRunning(container) {
  const profile = appState.profile;

  let seconds = 0;
  let distanceKm = 0;
  let running = false;
  let stopGps = null;
  let timerInterval = null;
  let manualMode = !isGeolocationSupported();

  const distanceEl = h('div', { class: 'timer-display__value', style: 'font-size:2.4rem;' }, '0.00 km');
  const timeEl = h('div', { class: 'text-tertiary' }, '00:00');
  const statusEl = h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption); margin-top:4px;' },
    manualMode ? 'GPS unavailable — manual entry mode.' : 'GPS ready.');

  const manualStepperValue = h('div', { class: 'stepper__value' }, '0.0');
  const manualStepper = h('div', { class: 'stepper', style: 'margin-top:var(--space-m);' }, [
    h('button', {
      class: 'stepper__btn',
      onClick: () => { distanceKm = Math.max(0, Math.round((distanceKm - 0.1) * 10) / 10); manualStepperValue.textContent = distanceKm.toFixed(1); soundService.click(); },
    }, '−'),
    manualStepperValue,
    h('button', {
      class: 'stepper__btn',
      onClick: () => { distanceKm = Math.round((distanceKm + 0.1) * 10) / 10; manualStepperValue.textContent = distanceKm.toFixed(1); soundService.click(); },
    }, '+'),
  ]);
  manualStepper.style.display = manualMode ? 'flex' : 'none';

  const startBtn = createButton({ label: 'Start Run', variant: 'primary', onClick: () => toggle() });
  const finishBtn = createButton({ label: 'Finish Run', variant: 'secondary', disabled: true, onClick: () => finish() });

  function tick() {
    seconds += 1;
    timeEl.textContent = formatRunTime(seconds);
  }

  function toggle() {
    soundService.workoutStart();
    hapticService.tap();
    if (running) {
      clearInterval(timerInterval);
      if (stopGps) stopGps();
      running = false;
      startBtn.querySelector('span').textContent = 'Resume';
    } else {
      timerInterval = setInterval(tick, 1000);
      if (!manualMode) {
        stopGps = startGpsTracking(
          (km) => { distanceKm = km; distanceEl.textContent = `${km.toFixed(2)} km`; },
          () => {
            manualMode = true;
            statusEl.textContent = 'GPS signal lost — switched to manual entry.';
            manualStepper.style.display = 'flex';
          },
        );
      }
      running = true;
      startBtn.querySelector('span').textContent = 'Pause';
      finishBtn.disabled = false;
    }
  }

  async function finish() {
    if (running) {
      clearInterval(timerInterval);
      if (stopGps) stopGps();
    }
    if (distanceKm <= 0) {
      showToast('Log at least some distance before finishing.', 'warning');
      return;
    }
    const { record, newAchievements } = await logRun(distanceKm, Math.max(seconds, 60), manualMode ? 'manual' : 'gps');
    soundService.missionCompleted();
    hapticService.success();
    showToast(`Run logged: ${record.distanceKm} km`, 'success');
    if (newAchievements.length > 0) {
      showToast(`Achievement unlocked: ${newAchievements[0].title}`, 'success');
    }
    router.navigate('/dashboard');
  }

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', {
        class: 'onboarding__back', 'aria-label': 'Back',
        onClick: () => { if (timerInterval) clearInterval(timerInterval); if (stopGps) stopGps(); router.navigate('/dashboard'); },
      }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Running' })]),
    ]),

    h('div', { class: 'card', style: 'margin-top:var(--space-m); text-align:center;' }, [statusEl]),

    h('div', { class: 'timer-display' }, [
      distanceEl,
      timeEl,
      manualStepper,
    ]),

    h('div', { class: 'timer-controls' }, [startBtn, finishBtn]),
  ]);

  container.appendChild(el);

  return () => { if (timerInterval) clearInterval(timerInterval); if (stopGps) stopGps(); };
}
