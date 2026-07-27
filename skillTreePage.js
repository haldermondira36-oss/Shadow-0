/**
 * ASCEND — SKILL TREE SCREEN
 * PART 3A/3B — SKILL TREE. Strength, Endurance, Discipline, Knowledge,
 * Focus, Recovery, Confidence, Consistency — each leveling independently.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { getSkillTree } from '../engines/skillEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { icon } from '../utils/icons.js';

export async function renderSkillTree(container) {
  const profile = appState.profile;
  const skills = getSkillTree(profile);

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/dashboard') }, [icon('chevronLeft')]),
      h('div', { style: 'flex:1;' }, [createTopBar(profile, { title: 'Skill Tree' })]),
    ]),

    h('div', { class: 'stack', style: 'margin-top:var(--space-m);' },
      skills.map((skill) => h('div', { class: 'card' }, [
        h('div', { class: 'row row--between', style: 'margin-bottom:8px;' }, [
          h('div', { class: 'row row--gap-xs' }, [icon(skill.icon), h('span', { class: 'concept-card__title' }, skill.label)]),
          h('span', { class: 'badge badge--rank' }, `LV ${skill.level}`),
        ]),
        h('div', { class: 'bar' }, [h('div', { class: 'bar__fill', style: `width:${Math.round(skill.progress * 100)}%;` })]),
      ]))),
  ]);

  container.appendChild(el);
}
