/**
 * ASCEND — WEEKLY / MONTHLY REVIEW
 * PART 5 — WEEKLY REVIEW / MONTHLY REVIEW. Single page parameterized by
 * `period` (weekly|monthly), backed entirely by real aggregated history.
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { getWeeklyReview, getMonthlyReview } from '../engines/aiCoachEngine.js';
import { createTopBar } from '../components/TopBar.js';
import { icon } from '../utils/icons.js';

export async function renderReview(container, params) {
  const period = params.period === 'monthly' ? 'monthly' : 'weekly';
  const profile = appState.profile;
  const review = period === 'monthly' ? await getMonthlyReview(profile) : await getWeeklyReview(profile);

  const el = h('div', { class: 'page page--with-nav' }, [
    h('div', { class: 'row row--gap-s' }, [
      h('button', { class: 'onboarding__back', 'aria-label': 'Back', onClick: () => router.navigate('/coach') }, [icon('chevronLeft')]),
      h('div', { class: 'section-title' }, period === 'monthly' ? 'Monthly Review' : 'Weekly Review'),
    ]),

    h('div', { class: 'card card--glow-accent anim-rise', style: 'margin-top:var(--space-m); text-align:center;' }, [
      h('div', { class: 'eyebrow' }, 'CONSISTENCY'),
      h('div', { style: 'font-family:var(--font-display); font-size:2.2rem; font-weight:700; margin-top:4px;' }, `${Math.round(review.consistency * 100)}%`),
      h('div', { class: 'bar', style: 'margin-top:var(--space-s);' }, [
        h('div', { class: 'bar__fill', style: `width:${Math.round(review.consistency * 100)}%;` }),
      ]),
    ]),

    h('div', { class: 'grid-2', style: 'margin-top:var(--space-m);' }, [
      reviewMiniStat(`${review.completedMissions}/${review.totalMissions}`, 'Missions'),
      reviewMiniStat(String(review.workoutsCompleted), 'Workouts'),
      reviewMiniStat(`+${review.xpEarned}`, 'XP Earned'),
      reviewMiniStat(`${review.days}d`, 'Period'),
    ]),

    review.bestDay ? h('div', { class: 'card', style: 'margin-top:var(--space-m);' }, [
      h('div', { class: 'row row--between' }, [
        h('span', { class: 'text-secondary', style: 'font-size:var(--fs-body-s);' }, 'Best Day'),
        h('span', { class: 'badge badge--success' }, `${review.bestDay.date} · ${Math.round(review.bestDay.rate * 100)}%`),
      ]),
      review.weakestDay ? h('div', { class: 'row row--between', style: 'margin-top:8px;' }, [
        h('span', { class: 'text-secondary', style: 'font-size:var(--fs-body-s);' }, 'Weakest Day'),
        h('span', { class: 'badge badge--danger' }, `${review.weakestDay.date} · ${Math.round(review.weakestDay.rate * 100)}%`),
      ]) : null,
    ]) : null,

    h('div', { class: 'card', style: 'margin-top:var(--space-m); display:flex; gap:var(--space-s);' }, [
      icon('brain', 'concept-card__icon'),
      h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s);' }, review.suggestion),
    ]),
  ]);

  container.appendChild(el);
}

function reviewMiniStat(value, label) {
  return h('div', { class: 'card', style: 'text-align:center;' }, [
    h('div', { style: 'font-family:var(--font-display); font-size:1.15rem; font-weight:700;' }, value),
    h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, label),
  ]);
}
