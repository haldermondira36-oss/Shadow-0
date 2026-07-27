/**
 * ASCEND — MISSION CARD
 * Used on the Dashboard and Quest screen. Shows icon, name, XP reward,
 * status, and a complete action wired straight into the Quest Engine.
 */

import { h } from '../utils/dom.js';
import { icon } from '../utils/icons.js';
import { soundService } from '../services/soundService.js';
import { hapticService } from '../services/hapticService.js';
import { MISSION_STATUS } from '../utils/config.js';

export function createMissionCard(mission, { onComplete = () => {}, compact = false } = {}) {
  const isDone = mission.status === MISSION_STATUS.COMPLETED;
  const isSkipped = mission.status === MISSION_STATUS.SKIPPED;

  const card = h('div', { class: `card mission-card ${isDone ? 'mission-card--done' : ''}` }, [
    h('div', { class: 'mission-card__icon' }, [icon(mission.icon)]),
    h('div', { class: 'mission-card__body' }, [
      h('div', { class: 'mission-card__title' }, mission.title),
      compact ? null : h('div', { class: 'mission-card__desc' }, mission.description),
      h('div', { class: 'mission-card__meta' }, [
        h('span', { class: 'badge badge--rank' }, `+${mission.xp} XP`),
        h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, `+${mission.coins} coins`),
      ]),
    ]),
    h('button', {
      class: `mission-card__action ${isDone ? 'is-done' : ''}`,
      disabled: isDone,
      'aria-label': isDone ? 'Completed' : 'Complete mission',
      onClick: async (e) => {
        e.stopPropagation();
        if (isDone) return;
        soundService.missionCompleted();
        hapticService.success();
        await onComplete(mission);
      },
    }, [icon('check')]),
  ]);

  if (isSkipped) card.classList.add('mission-card--skipped');
  return card;
}
