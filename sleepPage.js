/**
 * ASCEND — SLEEP / RECOVERY SCREEN
 * PART 6 — SLEEP RECORDS. Logs against the player's own onboarding sleep
 * target and immediately reflects the real recoveryScore change.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { getTodaySleep, logSleep, targetSleepHours } from '../engines/sleepEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { createButton } from '../components/Button.js';
import { showToast } from '../components/Toast.js';
import { soundService } from '../services/soundService.js';
import { icon } from '../utils/icons.js';

const QUALITIES = [
  { key: 'rough', emoji: '😣' },
  { key: 'low', emoji: '😕' },
  { key: 'okay', emoji: '😐' },
  { key: 'good', emoji: '🙂' },
  { key: 'great', emoji: '😄' },
];

export async function renderSleep(container) {
  const profile = appState.profile;
  const target = targetSleepHours(profile);
  const existing = await getTodaySleep();

  let hours = existing.hours ?? target;
  let quality = existing.quality ?? 'good';

  const valueEl = h('div', { class: 'stepper__value' }, hours.toFixed(1));

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Sleep' })]),
    ]),

    h('div', { class: 'card anim-rise', style: 'margin-top:var(--space-m); text-align:center;' }, [
      h('div', { class: 'eyebrow' }, 'RECOVERY SCORE'),
      h('div', { style: 'font-family:var(--font-display); font-size:2rem; font-weight:700; margin-top:4px;' }, `${Math.round(profile.recoveryScore)}`),
      h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, `Your target sleep is ${target}h based on your onboarding schedule.`),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Hours Slept') ]),
    h('div', { class: 'stepper' }, [
      h('button', {
        class: 'stepper__btn', onClick: () => { hours = Math.max(0, Math.round((hours - 0.5) * 2) / 2); valueEl.textContent = hours.toFixed(1); soundService.click(); },
      }, '−'),
      valueEl,
      h('button', {
        class: 'stepper__btn', onClick: () => { hours = Math.min(14, Math.round((hours + 0.5) * 2) / 2); valueEl.textContent = hours.toFixed(1); soundService.click(); },
      }, '+'),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Sleep Quality') ]),
    h('div', { class: 'sleep-quality-row' }, QUALITIES.map((q) => {
      const btn = h('button', {
        class: 'sleep-quality-btn',
        'aria-pressed': String(q.key === quality),
        onClick: () => {
          soundService.click();
          quality = q.key;
          container.querySelectorAll('.sleep-quality-btn').forEach((b) => b.setAttribute('aria-pressed', 'false'));
          btn.setAttribute('aria-pressed', 'true');
        },
      }, q.emoji);
      return btn;
    })),

    h('div', { style: 'margin-top:var(--space-l);' }, [
      createButton({
        label: 'Log Sleep', variant: 'primary', block: true,
        onClick: async () => {
          await logSleep(hours, quality);
          soundService.missionCompleted();
          showToast('Sleep logged. Recovery updated.', 'success');
          router.replace('/sleep');
        },
      }),
    ]),
  ]);

  container.appendChild(el);
}
