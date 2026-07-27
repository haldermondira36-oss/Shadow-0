/**
 * ASCEND — ACHIEVEMENTS SCREEN
 * PART 3A/3B — ACHIEVEMENTS. Every card reflects a real, persisted unlock
 * state from achievementEngine — nothing here is pre-marked as earned.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { getAllAchievementsWithStatus } from '../engines/achievementEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { icon } from '../utils/icons.js';

export async function renderAchievements(container) {
  const profile = appState.profile;
  const achievements = await getAllAchievementsWithStatus();
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Achievements' })]),
    ]),

    h('div', { class: 'card', style: 'margin-top:var(--space-m); text-align:center;' }, [
      h('div', { style: 'font-family:var(--font-display); font-size:1.6rem; font-weight:700;' }, `${unlockedCount} / ${achievements.length}`),
      h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, 'Achievements Unlocked'),
    ]),

    h('div', { class: 'stack', style: 'margin-top:var(--space-m);' },
      achievements.map((a) => h('div', { class: `card ${a.unlocked ? '' : 'mission-card--skipped'}`, style: 'display:flex; align-items:center; gap:var(--space-s);' }, [
        h('div', { class: 'mission-card__icon', style: a.unlocked ? '' : 'background:var(--color-surface-glass); color:var(--color-text-tertiary);' }, [icon(a.icon)]),
        h('div', { style: 'flex:1;' }, [
          h('div', { class: 'mission-card__title' }, a.title),
          h('div', { class: 'mission-card__desc' }, a.desc),
        ]),
        a.unlocked ? h('span', { class: 'badge badge--success' }, 'Earned') : h('span', { class: 'badge', style: 'color:var(--color-text-tertiary);' }, [icon('shield')]),
      ]))),
  ]);

  container.appendChild(el);
}
