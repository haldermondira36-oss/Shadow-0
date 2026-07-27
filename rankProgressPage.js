/**
 * ASCEND — RANK PROGRESS SCREEN
 * PART_3A page list — RANK PROGRESS. Full timeline through all 12 ranks,
 * driven entirely by rankEngine against the player's real level.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { rankProgress } from '../engines/rankEngine.js';
import { RANKS } from '../utils/config.js';
import { createTopBar } from '../components/TopBar.js';
import { icon } from '../utils/icons.js';

export async function renderRankProgress(container) {
  const profile = appState.profile;
  const { current, next, progress } = rankProgress(profile);
  const currentIndex = RANKS.findIndex((r) => r.key === current.key);

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Rank Progress' })]),
    ]),

    h('div', { class: 'card card--glow-accent anim-rise', style: 'margin-top:var(--space-m); text-align:center;' }, [
      h('div', { class: 'eyebrow' }, 'CURRENT RANK'),
      h('div', { style: 'font-family:var(--font-display); font-size:2rem; font-weight:700; margin-top:4px;' }, current.label),
      next ? h('div', { style: 'margin-top:var(--space-s);' }, [
        h('div', { class: 'bar' }, [h('div', { class: 'bar__fill', style: `width:${Math.round(progress * 100)}%;` })]),
        h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption); margin-top:6px;' }, `Level ${profile.level} → ${next.minLevel} for ${next.label}`),
      ]) : h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption); margin-top:6px;' }, 'Maximum rank reached.'),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Rank Timeline')]),
    h('div', { class: 'stack stack--tight' }, RANKS.map((rank, i) => {
      const state = i < currentIndex ? 'past' : i === currentIndex ? 'current' : 'future';
      return h('div', {
        class: 'card',
        style: `display:flex; align-items:center; gap:var(--space-s); ${state === 'future' ? 'opacity:0.55;' : ''} ${state === 'current' ? 'border-color:var(--color-accent);' : ''}`,
      }, [
        h('div', { class: 'mission-card__icon' }, [icon(state === 'past' ? 'check' : state === 'current' ? 'star' : 'lock')]),
        h('div', { style: 'flex:1;' }, [
          h('div', { class: 'mission-card__title' }, rank.label),
          h('div', { class: 'mission-card__desc' }, `Requires Level ${rank.minLevel}`),
        ]),
        state === 'current' ? h('span', { class: 'badge badge--rank' }, 'Current') : null,
      ]);
    })),
  ]);

  container.appendChild(el);
}
