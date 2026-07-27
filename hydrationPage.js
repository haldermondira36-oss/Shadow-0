/**
 * ASCEND — HYDRATION TRACKER
 * PART 3B — HYDRATION TRACKER. Goal computed from body weight; every log
 * is real and persisted immediately.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { getTodayHydration, logWater, dailyWaterGoalMl } from '../engines/hydrationEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { showToast } from '../components/Toast.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { icon } from '../utils/icons.js';

function buildWaterRing(progress) {
  const size = 180;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(1, progress));

  const wrap = document.createElement('div');
  wrap.className = 'water-ring-wrap';
  wrap.innerHTML = `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="${stroke}" />
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#2FE0E8" stroke-width="${stroke}"
        stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${offset}" style="transition: stroke-dashoffset 400ms ease-out;" />
    </svg>
  `;
  return wrap;
}

export async function renderHydration(container) {
  const profile = appState.profile;
  const goal = dailyWaterGoalMl(profile);
  let record = await getTodayHydration();

  const ringSlot = h('div', {});
  const logSlot = h('div', { class: 'card', style: 'margin-top:var(--space-m);' });

  function paint() {
    ringSlot.innerHTML = '';
    const ring = buildWaterRing(record.totalMl / goal);
    const label = h('div', { class: 'water-ring-wrap__label' }, [
      h('div', { class: 'water-ring-wrap__value' }, `${record.totalMl}`),
      h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, `of ${goal} ml`),
    ]);
    ring.appendChild(label);
    ringSlot.appendChild(ring);

    logSlot.innerHTML = '';
    logSlot.appendChild(h('div', { class: 'section-title', style: 'margin-bottom:var(--space-xs);' }, "Today's Log"));
    if (record.logs.length === 0) {
      logSlot.appendChild(h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, 'No water logged yet today.'));
    } else {
      [...record.logs].reverse().forEach((log) => {
        logSlot.appendChild(h('div', { class: 'log-row' }, [
          h('span', {}, `+${log.amountMl} ml`),
          h('span', {}, new Date(log.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
        ]));
      });
    }
  }
  paint();

  async function addWater(amount) {
    soundService.click();
    hapticService.tap();
    const before = record.totalMl;
    record = await logWater(profile, amount);
    paint();
    if (before < goal && record.totalMl >= goal) {
      soundService.missionCompleted();
      showToast('Hydration goal reached!', 'success');
    }
  }

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Hydration' })]),
    ]),

    h('div', { class: 'card anim-rise', style: 'margin-top:var(--space-m); padding:var(--space-l);' }, [ringSlot]),

    h('div', { class: 'quick-add-row', style: 'margin-top:var(--space-m);' }, [
      h('button', { class: 'quick-add-btn', onClick: () => addWater(250) }, '+250ml'),
      h('button', { class: 'quick-add-btn', onClick: () => addWater(500) }, '+500ml'),
      h('button', { class: 'quick-add-btn', onClick: () => addWater(750) }, '+750ml'),
    ]),

    logSlot,
  ]);

  container.appendChild(el);
}
