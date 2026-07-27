/**
 * ASCEND — HOME DASHBOARD (Phase 2)
 * Player Level, Rank, Today's XP, Today's Missions, Workout, Daily
 * Progress, Streak, Energy, Discipline, Quick Actions — all wired to
 * live state and the Quest/Workout engines (PART 3B — HOME DASHBOARD).
 */

import { h } from '../utils/dom.js';
import { appState } from '../core/state.js';
import { router } from '../core/router.js';
import { levelProgress, xpRequiredForLevel } from '../engines/xpEngine.js';
import { rankProgress } from '../engines/rankEngine.js';
import { getTodayMissions, completeMission } from '../engines/questEngine.js';
import { getTodayWorkout } from '../engines/workoutEngine.js';
import { getDailyAdvice } from '../engines/aiCoachEngine.js';
import { createXpBar } from '../components/ProgressBar.js';
import { createMissionCard } from '../components/MissionCard.js';
import { createWorkoutCard } from '../components/WorkoutCard.js';
import { createTopBar } from '../components/TopBar.js';
import { icon } from '../utils/icons.js';
import { greetingForHour, formatNumber } from '../utils/helpers.js';

function statCard(iconName, value, label) {
  return h('div', { class: 'card', style: 'text-align:center;' }, [
    icon(iconName, 'concept-card__icon'),
    h('div', { style: 'font-family:var(--font-display); font-size:1.3rem; font-weight:700; margin-top:6px;' }, formatNumber(value)),
    h('div', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, label),
  ]);
}

function quickAction(iconName, label, onClick) {
  return h('button', { class: 'card', style: 'text-align:center; padding:var(--space-s);', onClick }, [
    icon(iconName, 'concept-card__icon'),
    h('div', { style: 'font-size:var(--fs-caption); margin-top:4px;' }, label),
  ]);
}

export async function renderDashboard(container) {
  const profile = appState.profile;
  const { current: rank, next: nextRank } = rankProgress(profile);
  const xpPct = levelProgress(profile);
  const xpNeeded = xpRequiredForLevel(profile.level);

  const [missions, workout] = await Promise.all([
    getTodayMissions(),
    getTodayWorkout(profile),
  ]);
  const xpBar = createXpBar(xpPct);

  const missionListEl = h('div', { class: 'mission-list' });
  const previewMissions = missions.slice(0, 3);

  async function handleComplete(mission) {
    await completeMission(mission.id);
    router.replace('/dashboard'); // re-render with fresh state
  }

  previewMissions.forEach((m) => {
    missionListEl.appendChild(createMissionCard(m, { onComplete: handleComplete, compact: true }));
  });

  const el = h('div', { class: 'page page--with-nav' }, [
    createTopBar(profile),

    h('div', { class: 'card card--glow-accent anim-rise', style: 'margin-top:var(--space-m);' }, [
      h('div', { class: 'row row--between' }, [
        h('div', {}, [
          h('div', { class: 'eyebrow' }, greetingForHour().toUpperCase()),
          h('div', { style: 'font-family:var(--font-display); font-size:1.4rem; font-weight:700; margin-top:2px;' }, profile.name || 'Player'),
        ]),
        h('div', { class: 'badge badge--rank' }, rank.label),
      ]),
      h('div', { style: 'margin-top:var(--space-m);' }, [xpBar]),
      h('div', { class: 'row row--between', style: 'margin-top:6px;' }, [
        h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, `${formatNumber(profile.xp)} / ${formatNumber(xpNeeded)} XP`),
        h('span', { class: 'text-tertiary', style: 'font-size:var(--fs-caption);' }, nextRank ? `Next: ${nextRank.label}` : 'Max Rank'),
      ]),
    ]),

    h('div', { class: 'grid-2', style: 'margin-top:var(--space-m);' }, [
      statCard('flame', profile.currentStreak, 'Day Streak'),
      statCard('bolt', profile.energy, 'Energy'),
      statCard('shield', profile.disciplineScore, 'Discipline'),
      statCard('star', profile.coins, 'Coins'),
    ]),

    h('div', { class: 'card', style: 'margin-top:var(--space-m); display:flex; align-items:center; gap:var(--space-s);' }, [
      icon('brain', 'concept-card__icon'),
      h('div', { style: 'flex:1;' }, [
        h('div', { class: 'eyebrow' }, 'AI COACH'),
        h('div', { class: 'text-secondary', style: 'font-size:var(--fs-body-s); margin-top:2px;' }, getDailyAdvice(profile, missions)),
      ]),
    ]),

    h('div', { class: 'grid-3', style: 'margin-top:var(--space-m);' }, [
      quickAction('brain', 'AI Coach', () => router.navigate('/coach')),
      quickAction('trophy', 'Achievements', () => router.navigate('/achievements')),
      quickAction('star', 'Skill Tree', () => router.navigate('/skills')),
    ]),

    h('div', { class: 'section-header' }, [h('div', { class: 'section-title' }, 'Life Tracker')]),
    h('div', { class: 'grid-3' }, [
      quickAction('drop', 'Hydration', () => router.navigate('/hydration')),
      quickAction('target', 'Nutrition', () => router.navigate('/nutrition')),
      quickAction('moon', 'Sleep', () => router.navigate('/sleep')),
    ]),
    h('div', { class: 'grid-3', style: 'margin-top:var(--space-xs);' }, [
      quickAction('brain', 'Study', () => router.navigate('/study')),
      quickAction('book', 'Reading', () => router.navigate('/reading')),
      quickAction('star', 'Journal', () => router.navigate('/journal')),
    ]),
    h('div', { class: 'grid-3', style: 'margin-top:var(--space-xs);' }, [
      quickAction('flame', 'Running', () => router.navigate('/running')),
      quickAction('moon', 'Meditation', () => router.navigate('/meditation')),
      quickAction('shield', 'Inventory', () => router.navigate('/inventory')),
    ]),

    h('div', { class: 'section-header' }, [
      h('div', { class: 'section-title' }, "Today's Missions"),
      h('button', { class: 'section-header__link', onClick: () => router.navigate('/quests') }, `${missions.filter((m) => m.status === 'completed').length}/${missions.length} →`),
    ]),
    missionListEl,

    h('div', { class: 'section-header' }, [
      h('div', { class: 'section-title' }, 'Workout'),
    ]),
    createWorkoutCard(workout),
  ]);

  container.appendChild(el);
}
