/**
 * ASCEND — INVENTORY SCREEN
 * PART_3A page list — INVENTORY. Every entry reflects real, persisted
 * player state: coin balance, rank-gated theme unlocks, rank-history
 * titles, and earned achievement badges.
 */

import { h } from '../utils/dom.js';
import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { isRankAtLeast } from '../engines/rankEngine.js';
import { getAllAchievementsWithStatus } from '../engines/achievementEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { icon } from '../utils/icons.js';
import { THEME_UNLOCKS } from '../utils/config.js';
import { formatNumber } from '../utils/helpers.js';

export async function renderInventory(container) {
  const profile = appState.profile;
  const [rankHistory, achievements] = await Promise.all([
    db.getAll('history').then((all) => all.filter((r) => r.type === 'rank').sort((a, b) => new Date(a.achievedAt) - new Date(b.achievedAt))),
    getAllAchievementsWithStatus(),
  ]);
  const earnedBadges = achievements.filter((a) => a.unlocked);

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Inventory' })]),
    ]),

    h('div', { class: 'card card--glow-xp anim-rise', style: 'margin-top:var(--space-m); text-align:center;' }, [
      icon('star', 'concept-card__icon'),
      h('div', { style: 'font-family:var(--font-display); font-size:1.6rem; font-weight:700; margin-top:4px;' }, formatNumber(profile.coins)),
      h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, 'Coins'),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Themes')]),
    h('div', { class: 'stack stack--tight' }, THEME_UNLOCKS.map((t) => {
      const unlocked = isRankAtLeast(profile, t.requiresRank);
      return h('div', { class: `card ${unlocked ? '' : 'mission-card--skipped'}`, style: 'display:flex; align-items:center; gap:var(--space-s);' }, [
        h('div', { class: 'mission-card__icon' }, [icon(unlocked ? 'star' : 'lock')]),
        h('div', { style: 'flex:1;' }, [
          h('div', { class: 'mission-card__title' }, t.label),
          h('div', { class: 'mission-card__desc' }, unlocked ? 'Unlocked' : `Unlocks at ${t.requiresRank}-Rank`),
        ]),
        unlocked ? h('span', { class: 'badge badge--success' }, 'Owned') : null,
      ]);
    })),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Titles')]),
    rankHistory.length === 0
      ? h('div', { class: 'empty-state card' }, [
        icon('trophy', 'empty-state__icon'),
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, 'Your first rank-up will appear here.'),
      ])
      : h('div', { class: 'stack stack--tight' }, [...rankHistory].reverse().map((r) => h('div', { class: 'card', style: 'display:flex; justify-content:space-between; align-items:center;' }, [
        h('span', { class: 'concept-card__title' }, r.rankLabel),
        h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, new Date(r.achievedAt).toLocaleDateString()),
      ]))),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, `Badges (${earnedBadges.length})`)]),
    earnedBadges.length === 0
      ? h('div', { class: 'empty-state card' }, [
        icon('shield', 'empty-state__icon'),
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-body-s);' }, 'No badges earned yet — check Achievements.'),
      ])
      : h('div', { class: 'grid-3' }, earnedBadges.map((b) => h('div', { class: 'card', style: 'text-align:center;' }, [
        icon(b.icon, 'concept-card__icon'),
        h('div', { style: 'font-size:var(--fs-caption); margin-top:4px;' }, b.title),
      ]))),
  ]);

  container.appendChild(el);
}
