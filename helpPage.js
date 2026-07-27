/**
 * ASCEND — HELP SCREEN
 * PART_3A page list — HELP. Documents the systems actually shipped in
 * the app, not generic filler.
 */

import { h } from '../utils/dom.js';
import { router } from '../core/router.js';
import { icon } from '../utils/icons.js';

const FAQ = [
  { q: 'How do I earn XP?', a: 'Complete daily quests, finish a workout, log meals, water, sleep, study/reading sessions, or write a journal entry. Every real action has an XP value.' },
  { q: 'How does rank work?', a: 'Rank is based on your Level, with a minimum Discipline Score required to advance past D-Rank. Check Rank Progress for the full timeline.' },
  { q: 'What happens if I miss a day?', a: 'Your current streak resets, but nothing is deleted and your longest streak is never reduced. The System is built to help you restart, not punish you.' },
  { q: 'How is my workout chosen?', a: 'The Workout Engine builds a session from your goal, experience level, and training location — it rotates daily rather than repeating the same exercises.' },
  { q: 'How are my calorie and protein goals calculated?', a: 'Using the Mifflin-St Jeor formula from your age, height, weight and activity level, adjusted for your fitness goal.' },
  { q: 'Does Running Mode use real GPS?', a: 'Yes, when your device grants location permission. If GPS is unavailable, you can log distance manually instead.' },
  { q: 'Is my data private?', a: 'Everything is stored locally on your device. Nothing is uploaded anywhere. You can export a full backup or reset your progress from Profile → Data.' },
  { q: 'How do Skills level up?', a: 'Each skill (Strength, Endurance, Discipline, Knowledge, Focus, Recovery, Confidence, Consistency) accumulates points from the specific actions that should train it.' },
];

export async function renderHelp(container) {
  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/profile') }, [icon('chevronLeft')]),
      h('div', { class: 'section-title' }, 'Help'),
    ]),

    h('div', { class: 'stack', style: 'margin-top:var(--space-m);' }, FAQ.map((item) => h('div', { class: 'card' }, [
      h('div', { class: 'concept-card__title' }, item.q),
      h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s); margin-top:4px;' }, item.a),
    ]))),
  ]);

  container.appendChild(el);
}
