/**
 * ASCEND — ABOUT SCREEN
 * PART_3A page list — ABOUT.
 */

import { h } from '../utils/dom.js';
import { router } from '../core/router.js';
import { appState } from '../core/state.js';
import { icon } from '../utils/icons.js';

export async function renderAbout(container) {
  const version = appState.meta?.appVersion || '1.0.0';

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/profile') }, [icon('chevronLeft')]),
      h('div', { class: 'section-title' }, 'About'),
    ]),

    h('div', { class: 'card anim-rise', style: 'margin-top:var(--space-m); text-align:center; padding:var(--space-l);' }, [
      h('div', { style: 'font-family:var(--font-display); font-size:2rem; font-weight:700; background:var(--gradient-accent); -webkit-background-clip:text; background-clip:text; color:transparent;' }, 'ASCEND'),
      h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption); margin-top:4px;' }, `Version ${version}`),
    ]),

    h('div', { class: 'card', style: 'margin-top:var(--space-m);' }, [
      h('div', { class: 'concept-card__title' }, 'What ASCEND is'),
      h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s); margin-top:4px;' },
        'A local-first life-RPG: your workouts, hydration, nutrition, sleep, study, reading and journaling all feed one XP, Rank and Skill system.'),
    ]),

    h('div', { class: 'card', style: 'margin-top:var(--space-s);' }, [
      h('div', { class: 'concept-card__title' }, 'Privacy'),
      h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s); margin-top:4px;' },
        'All data is stored locally on this device using IndexedDB. Nothing is sent to a server. You control export and deletion from Profile → Data.'),
    ]),

    h('div', { class: 'card', style: 'margin-top:var(--space-s);' }, [
      h('div', { class: 'concept-card__title' }, 'Offline-First'),
      h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s); margin-top:4px;' },
        'ASCEND is a installable Progressive Web App. Once loaded, it keeps working without an internet connection.'),
    ]),
  ]);

  container.appendChild(el);
}
