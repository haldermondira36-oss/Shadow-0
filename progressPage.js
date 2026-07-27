/**
 * ASCEND — PROGRESS SCREEN
 * Real statistics pulled from the local database — no simulated numbers
 * (PART 3B — PROGRESS SCREEN / PART 2B — STATISTICS).
 */

import { h } from '../utils/dom.js';
import { db } from '../core/db.js';
import { appState } from '../core/state.js';
import { createTopBar } from '../components/TopBar.js';
import { cumulativeXpForLevel } from '../engines/xpEngine.js';
import { formatNumber, todayISO } from '../utils/helpers.js';
import { icon } from '../utils/icons.js';

function progressStatCard(iconName, value, label) {
  return h('div', { class: 'card', style: 'text-align:center;' }, [
    icon(iconName, 'concept-card__icon'),
    h('div', { style: 'font-family:var(--font-display); font-size:1.3rem; font-weight:700; margin-top:6px;' }, value),
    h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, label),
  ]);
}

export async function renderProgress(container) {
  const profile = appState.profile;
  const [allMissions, allHistory] = await Promise.all([
    db.getAll('missions'),
    db.getAll('history'),
  ]);

  const completedMissions = allMissions.filter((m) => m.status === 'completed');
  const completedWorkouts = allHistory.filter((h2) => h2.type === 'workout' && h2.status === 'completed');
  const lifetimeXp = cumulativeXpForLevel(profile.level) + profile.xp;

  // Build a 28-day activity heatmap from real mission-completion dates.
  const dateCounts = {};
  completedMissions.forEach((m) => {
    dateCounts[m.date] = (dateCounts[m.date] || 0) + 1;
  });

  const days = [];
  for (let i = 27; i >= 0; i -= 1) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    days.push(d);
  }

  const heatmap = h('div', { class: 'heatmap' }, days.map((d) => {
    const count = dateCounts[d] || 0;
    const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : 3;
    const cell = h('div', { class: 'heatmap__cell', title: `${d}: ${count} mission${count === 1 ? '' : 's'}` });
    cell.dataset.level = String(level);
    return cell;
  }));

  const el = h('div', { class: 'page page--with-nav' }, [
    createTopBar(profile, { title: 'Progress' }),

    h('div', { class: 'stat-grid', style: 'margin-top:var(--space-m);' }, [
      progressStatCard('trophy', formatNumber(completedMissions.length), 'Missions Completed'),
      progressStatCard('dumbbell', formatNumber(completedWorkouts.length), 'Workouts Logged'),
      progressStatCard('bolt', formatNumber(lifetimeXp), 'Lifetime XP'),
      progressStatCard('flame', formatNumber(profile.longestStreak), 'Longest Streak'),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Last 28 Days')]),
    h('div', { class: 'card' }, [heatmap]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Scores') ]),
    h('div', { class: 'stack stack--tight' }, [
      scoreRow('Discipline', profile.disciplineScore),
      scoreRow('Recovery', profile.recoveryScore),
      scoreRow('Energy', profile.energy),
    ]),
  ]);

  container.appendChild(el);
}

function scoreRow(label, value) {
  return h('div', { class: 'card', style: 'padding:var(--space-s) var(--space-m);' }, [
    h('div', { class: 'row row--between', style: 'margin-bottom:6px;' }, [
      h('span', { style: 'font-size:var(--fs-body-s);' }, label),
      h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, `${Math.round(value)}/100`),
    ]),
    h('div', { class: 'bar' }, [h('div', { class: 'bar__fill', style: `width:${Math.max(0, Math.min(100, value))}%;` })]),
  ]);
}
